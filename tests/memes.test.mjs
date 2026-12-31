import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateIds, versionAsset } from '../src/lib/assets.ts';
import { readLocale, localeSearch } from '../src/lib/locale.ts';
import { guardImage } from '../src/lib/playback.ts';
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

test('validate local GIFs, keep remote URLs unchanged', async () => {
  const remote = 'https://example.org/meme.gif?token=abc';
  assert.equal(await versionAsset(remote), remote);
  await assert.rejects(versionAsset('/missing-file.gif'), /ENOENT/);
  const item = memes.find(m => m.gif?.startsWith('/'));
  if (!item) return;
  const versioned = await versionAsset(item.gif, item);
  assert.match(versioned, /[?&]v=[a-f0-9]{16}/);
  await assert.rejects(versionAsset(item.gif, { ...item, width: item.width + 1 }), /expected GIF/);
});

test('cached poster failure falls back to GIF and disables poster restoration', () => {
  const card = { dataset: { hasPoster: 'true', playing: 'true' } };
  const img = Object.assign(new EventTarget(), {
    complete: true, naturalWidth: 0, src: '/a.webp', getAttribute() { return this.src; },
  });
  guardImage(img, '/a.gif', card);
  assert.equal(img.src, '/a.gif');
  assert.equal(card.dataset.hasPoster, 'false');
  assert.equal(card.dataset.playing, undefined);
});

test('every meme has exactly one of gif or video', () => {
  for (const meme of memes) {
    assert.equal(Boolean(meme.gif) !== Boolean(meme.video), true, meme.id);
    if (meme.video) assert.match(meme.video, /^https:\/\//, meme.id);
  }
});
