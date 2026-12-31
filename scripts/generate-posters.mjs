import { createHash } from 'node:crypto';
import { readFile, writeFile, readdir, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const MEMES_DIR = path.resolve('public/memes');
const POSTERS_DIR = path.join(MEMES_DIR, 'posters');
const force = process.argv.includes('--force');

async function isUpToDate(hash, stamp, outputPath) {
  if (force) return false;
  try {
    await stat(outputPath);
    return (await readFile(stamp, 'utf8')) === hash;
  } catch {
    return false;
  }
}

async function main() {
  await mkdir(POSTERS_DIR, { recursive: true });

  await mkdir('.astro/posters', { recursive: true });
  const entries = await readdir(MEMES_DIR, { withFileTypes: true });
  const gifFiles = entries
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.gif'))
    .map((entry) => entry.name)
    .sort();

  if (gifFiles.length === 0) {
    console.log('No .gif files found in public/memes/');
    return;
  }

  let generated = 0;
  let skipped = 0;

  for (const filename of gifFiles) {
    const inputPath = path.join(MEMES_DIR, filename);
    const stem = path.basename(filename, path.extname(filename));
    const outputPath = path.join(POSTERS_DIR, `${stem}.webp`);

    const gifStat = await stat(inputPath);
    const data = await readFile(inputPath);
    const hash = createHash('sha256').update(data).digest('hex');
    const stamp = path.join('.astro/posters', filename + '.sha256');
    if (await isUpToDate(hash, stamp, outputPath)) {
      skipped += 1;
      continue;
    }

    const image = sharp(data, { animated: false, page: 0 });
    const meta = await image.metadata();

    await image.webp({ quality: 82 }).toFile(outputPath);

    await writeFile(stamp, hash);
    const posterStat = await stat(outputPath);
    const gifKb = (gifStat.size / 1024).toFixed(1);
    const posterKb = (posterStat.size / 1024).toFixed(1);

    console.log(
      `✓ ${filename.padEnd(28)} ${meta.width}x${meta.height}  GIF ${gifKb}KB -> WebP ${posterKb}KB`
    );
    generated += 1;
  }

  console.log(
    `Posters ready (${generated} generated, ${skipped} up-to-date) in public/memes/posters/.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
