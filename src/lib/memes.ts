import { getCollection, type CollectionEntry } from 'astro:content';

export type MemeItem = CollectionEntry<'memes'>['data'];
export type Locale = 'zh' | 'en';

export async function getAllMemes(): Promise<MemeItem[]> {
  const entries = await getCollection('memes');
  return entries
    .map((entry) => entry.data)
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
}
