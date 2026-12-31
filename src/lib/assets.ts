import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

export function validateIds(items: { id: string }[]) {
  if (!Array.isArray(items)) throw new Error('memes.json must contain an array');
  const seen = new Set<string>();
  for (const { id } of items) {
    if (!id || seen.has(id)) throw new Error(`Missing or duplicate meme ID: ${id}`);
    seen.add(id);
  }
}

export async function versionAsset(src: string, gif?: { width: number; height: number }) {
  if (!src.startsWith('/')) return src;
  const url = new URL(src, 'https://local.invalid');
  const root = path.resolve('public');
  const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
  if (url.origin !== 'https://local.invalid' || !file.startsWith(root + path.sep)) {
    throw new Error(`Invalid local asset: ${src}`);
  }
  const data = await readFile(file);
  const { format, width, height } = await sharp(data).metadata();
  if (gif && (format !== 'gif' || width !== gif.width || height !== gif.height)) {
    throw new Error(`${src}: expected GIF ${gif.width}x${gif.height}, got ${format} ${width}x${height}`);
  }
  url.searchParams.set('v', createHash('sha256').update(data).digest('hex').slice(0, 16));
  return url.pathname + url.search + url.hash;
}
