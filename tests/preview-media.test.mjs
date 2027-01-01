import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

function preview(...args) {
  return execFileSync(process.execPath, ['scripts/preview-media.mjs', ...args], {
    encoding: 'utf8', stdio: 'pipe',
  }).trim();
}

for (const frames of [1, 3, 17]) {
  test(`preview samples ${frames} frame(s) in order and centers small images`, async (t) => {
    const dir = await mkdtemp(join(tmpdir(), 'preview-test-'));
    t.after(() => rm(dir, { recursive: true }));
    const file = join(dir, 'test image.gif');
    const pixels = Buffer.concat(Array.from({ length: frames }, (_, i) => Buffer.alloc(40 * 20 * 3, i * 10)));
    await sharp(pixels, { raw: { width: 40, height: 20 * frames, pageHeight: 20, channels: 3 } })
      .gif().toFile(file);
    const output = preview(file);
    t.after(() => rm(output));
    const { data, info } = await sharp(output).raw().toBuffer({ resolveWithObject: true });
    assert.deepEqual([info.width, info.height], [600, 600]);
    for (let i = 0; i < 9; i++) {
      const x = (i % 3) * 200 + 100;
      const y = Math.floor(i / 3) * 200 + 100;
      const center = (y * 600 + x) * info.channels;
      assert.equal(data[center], Math.round(i * (frames - 1) / 8) * 10);
      assert.equal(data[center - 30 * info.channels], 240);
    }
  });
}

test('preview rejects missing input and unsupported images', () => {
  assert.throws(() => preview(), /Usage:/);
  assert.throws(() => preview('public/favicon.svg'), /Expected a GIF/);
});

test('MP4 preview samples the first and last video frames', async t => {
  const { videoFrame } = await import('../scripts/media.mjs');
  const file = 'public/memes/cat-robbery.mp4';
  const output = preview(file);
  t.after(() => rm(output));
  const grid = sharp(output).removeAlpha();
  const { width, height } = await grid.metadata();
  assert.deepEqual([width, height], [600, 600]);
  for (const [frame, offset] of [[0, 0], [59, 400]]) {
    const tile = await grid.clone().extract({ left: offset, top: offset, width: 200, height: 200 }).raw().toBuffer();
    const expected = await sharp(videoFrame(file, frame))
      .resize(200, 200, { fit: 'contain', background: '#f0f0f0' }).raw().toBuffer();
    assert.ok(tile.equals(expected));
  }
});
