import { getCollection, type CollectionEntry } from 'astro:content';
import rawMemes from '../data/memes.json';
import { validateIds, versionAsset } from './assets';

export type MemeItem = CollectionEntry<'memes'>['data'];
export type Locale = 'zh' | 'en';

async function loadMemes(): Promise<MemeItem[]> {
  // The file loader overwrites duplicate IDs before getCollection sees them.
  validateIds(rawMemes);
  const entries = await getCollection('memes');
  const memes = entries.map(({ data }) => ({ ...data }));
  if (import.meta.env.PROD) {
    for (const meme of memes) {
      if (meme.gif) meme.gif = await versionAsset(meme.gif, meme);
      if (meme.poster) meme.poster = await versionAsset(meme.poster);
    }
  }
  return memes.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
}

let built: Promise<MemeItem[]> | undefined;
export function getAllMemes() {
  if (import.meta.env.DEV) return loadMemes();
  return built ??= loadMemes();
}
