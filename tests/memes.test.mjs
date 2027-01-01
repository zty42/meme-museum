import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateIds, versionAsset } from '../src/lib/assets.ts';
import { readLocale, localeSearch } from '../src/lib/locale.ts';
import { framePlan } from '../src/lib/gif.ts';
import sharp from 'sharp';
import memes from '../src/data/memes.json' with { type: 'json' };

test('explicit English survives navigation without replacing saved Chinese', (t) => {
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => 'zh' } });
  t.after(() => {
    if (storage) Object.defineProperty(globalThis, 'localStorage', storage);
    else delete globalThis.localStorage;
  });
  const params = new URLSearchParams('q=rabbit&lang=en');
  assert.equal(readLocale(params), 'en');
  assert.equal(localeSearch(readLocale(params), params), '?lang=en');
  assert.equal(readLocale(new URLSearchParams()), 'zh');
  assert.equal(localeSearch('en', new URLSearchParams()), '');
  assert.equal(localeSearch('zh', new URLSearchParams()), '?lang=zh');
});

test('reject duplicate IDs before collection deduplication', () => {
  assert.throws(() => validateIds([{ id: 'a' }, { id: 'a' }]), /duplicate/);
});

test('local MP4 metadata, content hashes and remote URLs', async () => {
  const remote = 'https://example.org/meme.mp4?token=abc';
  assert.equal((await versionAsset(remote)).url, remote);
  await assert.rejects(versionAsset('/missing-file.mp4'), /ENOENT/);
  await assert.rejects(versionAsset('//example.com/clip.mp4'), /Invalid local/);
  const item = memes.find(m => m.video.startsWith('/'));
  if (!item) return;
  const { url, times } = await versionAsset(item.video, item);
  assert.match(url, /[?&]v=[a-f0-9]{16}/);
  assert.ok(times.length && times.every((t, i) => !i || t > times[i - 1]));
  await assert.rejects(versionAsset(item.video, { ...item, width: item.width + 1 }), /expected MP4/);
});

test('GIF export caps 30 FPS at 15 without cumulative timing drift', () => {
  const plan = framePlan(2, Array.from({ length: 60 }, (_, i) => i * 1000 / 30));
  assert.equal(plan.length, 30);
  assert.equal(plan.reduce((sum, f) => sum + f.delay, 0), 2000);
  assert.ok(plan.every(f => [60, 70].includes(f.delay) && f.time > 0 && f.time < 2));
});

test('preserve slow and variable frame delays, including remote frame rates', () => {
  assert.deepEqual(framePlan(0.35, [0, 80, 170]).map(f => f.delay), [80, 90, 180]);
  assert.equal(framePlan(2, [], 10).length, 20);
  assert.equal(framePlan(2, [], 24).length, 30);
  assert.throws(() => framePlan(Infinity, []), /duration/);
});

test('worker writes a looping GIF with the requested frame delays and colors', async t => {
  const replies = [];
  globalThis.self = { postMessage: value => replies.push(value) };
  t.after(() => { delete globalThis.self; });
  await import('../src/lib/gif.worker.js');
  for (const last of [false, true]) {
    const pixels = new Uint8ClampedArray(last ? [0, 255, 0, 255] : [255, 0, 0, 255]);
    self.onmessage({ data: { pixels, width: 1, height: 1, delay: last ? 70 : 60, last } });
  }
  assert.equal(replies[0], null);
  const image = sharp(replies[1], { animated: true });
  const { format, pages, delay, loop } = await image.metadata();
  assert.deepEqual({ format, pages, delay, loop }, { format: 'gif', pages: 2, delay: [60, 70], loop: 0 });
  assert.deepEqual([...await image.removeAlpha().raw().toBuffer()], [255, 0, 0, 0, 255, 0]);
});

test('mobile preview picks one nearest card and skips hidden or peripheral cards', async () => {
  const { centeredCard } = await import('../src/lib/playback.ts');
  const card = (left, top) => ({
    getBoundingClientRect: () => ({ left, top, width: 200, height: 200 }),
  });
  const left = card(0, 300);
  const right = card(200, 300);
  const edge = card(100, 590);
  assert.equal(centeredCard([right, left], 400, 800), left);
  assert.equal(centeredCard([left, right], 400, 800), left);
  assert.equal(centeredCard([left, card(100, 150)], 400, 800), left);
  left.hidden = true;
  assert.equal(centeredCard([left, right], 400, 800), right);
  assert.equal(centeredCard([left, edge], 400, 800), undefined);
});
