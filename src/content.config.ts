import { defineCollection, z } from 'astro:content';
import { file } from 'astro/loaders';

const assetUrl = z
  .string()
  .refine(
    (val) => val.startsWith('/') || val.startsWith('https://') || val.startsWith('http://'),
    'Must be a root-relative path (e.g. /memes/foo.gif) or an HTTP(S) URL'
  );

const memes = defineCollection({
  loader: file('src/data/memes.json'),
  schema: z.object({
    id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    title: z.object({
      zh: z.string().min(1),
      en: z.string().min(1),
    }),
    gif: assetUrl.optional(),
    video: assetUrl.optional(),
    poster: assetUrl.optional(),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    tags: z.object({
      zh: z.array(z.string().min(1)).default([]),
      en: z.array(z.string().min(1)).default([]),
    }),
    keywords: z.array(z.string()).default([]),
    source: z.string().optional(),
    createdAt: z.string().date().optional(),
  }).refine((meme) => Boolean(meme.gif) !== Boolean(meme.video), {
    message: 'Exactly one of gif or video is required',
  }),
});

export const collections = { memes };
