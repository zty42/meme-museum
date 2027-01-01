import { getCollection, type CollectionEntry } from 'astro:content';
import rawMemes from '../data/memes.json';
import { validateIds, versionAsset } from './assets';

export type MemeItem = CollectionEntry<'memes'>['data'] & { times?: number[] };
export type Locale = 'zh' | 'en';

async function loadMemes(): Promise<MemeItem[]> {
  // The file loader overwrites duplicate IDs before getCollection sees them.
  validateIds(rawMemes);
  const entries = await getCollection('memes');
  const memes: MemeItem[] = [];
  for (const { data } of entries) {
    const video = await versionAsset(data.video, data);
    const poster = data.poster && (await versionAsset(data.poster)).url;
    memes.push({ ...data, video: video.url, poster, times: video.times });
  }
  return memes.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
}

let built: Promise<MemeItem[]> | undefined;
export function getAllMemes() {
  if (import.meta.env.DEV) return loadMemes();
  return built ??= loadMemes();
}
