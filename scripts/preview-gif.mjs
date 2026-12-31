import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

const cell = 200;
const size = cell * 3;
const background = '#f0f0f0';

async function preview(file) {
  if (!file || process.argv.length !== 3) {
    throw new Error('Usage: pnpm run preview-gif <file.gif>');
  }
  const data = await readFile(file);
  const { format, pages = 1 } = await sharp(data).metadata();
  if (format !== 'gif') throw new Error('Expected a GIF file');

  // Include both endpoints and reuse tiles for animations shorter than nine frames.
  const tiles = new Map();
  const layers = [];
  for (let i = 0; i < 9; i++) {
    const page = Math.round(i * (pages - 1) / 8);
    if (!tiles.has(page)) {
      const tile = await sharp(data, { page })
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
