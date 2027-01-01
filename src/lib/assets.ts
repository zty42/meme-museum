import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { inspectVideo } from '../../scripts/media.mjs';
import sharp from 'sharp';

export function validateIds(items: { id: string }[]) {
  if (!Array.isArray(items)) throw new Error('memes.json must contain an array');
  const seen = new Set<string>();
  for (const { id } of items) {
    if (!id || seen.has(id)) throw new Error(`Missing or duplicate meme ID: ${id}`);
    seen.add(id);
  }
}

export async function versionAsset(src: string, video?: { width: number; height: number }) {
  if (!src.startsWith('/')) return { url: src };
  const url = new URL(src, 'https://local.invalid');
  const root = path.resolve('public');
  const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
  if (url.origin !== 'https://local.invalid' || !file.startsWith(root + path.sep)) {
    throw new Error(`Invalid local asset: ${src}`);
  }
  const data = await readFile(file);
  let times: number[] | undefined;
  if (video) {
    const info = inspectVideo(file);
    if (info.width !== video.width || info.height !== video.height) {
      throw new Error(`${src}: expected MP4 ${video.width}x${video.height}, got ${info.width}x${info.height}`);
    }
    times = info.times;
  } else {
    await sharp(data).metadata();
  }
  url.searchParams.set('v', createHash('sha256').update(data).digest('hex').slice(0, 16));
  return { url: url.pathname + url.search + url.hash, times };
}
