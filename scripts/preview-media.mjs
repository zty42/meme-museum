import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inspectVideo, videoFrame } from './media.mjs';
import sharp from 'sharp';

const cell = 200;
const size = cell * 3;
const background = '#f0f0f0';

async function preview(file) {
  if (!file || process.argv.length !== 3) {
    throw new Error('Usage: pnpm run preview-media <file.mp4|file.gif>');
  }
  const video = /\.mp4$/i.test(file);
  const data = video ? null : await readFile(file);
  const meta = video ? inspectVideo(file) : await sharp(data).metadata();
  if (!video && meta.format !== 'gif') throw new Error('Expected a GIF or MP4 file');
  const pages = video ? meta.times.length : (meta.pages ?? 1);

  // Include both endpoints and reuse tiles for animations shorter than nine frames.
  const tiles = new Map();
  const layers = [];
  for (let i = 0; i < 9; i++) {
    const page = Math.round(i * (pages - 1) / 8);
    if (!tiles.has(page)) {
      const image = video ? sharp(videoFrame(file, page)) : sharp(data, { page });
      const tile = await image
        .resize(cell, cell, { fit: 'contain', background, withoutEnlargement: true })
        .flatten({ background })
        .png().toBuffer();
      tiles.set(page, tile);
    }
    layers.push({ input: tiles.get(page), left: (i % 3) * cell, top: Math.floor(i / 3) * cell });
  }

  const output = join(tmpdir(), `meme-preview-${randomUUID()}.png`);
  await sharp({ create: { width: size, height: size, channels: 3, background } })
    .composite(layers).png().toFile(output);
  console.log(output);
}

preview(process.argv[2]).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
