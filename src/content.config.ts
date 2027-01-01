import { defineCollection, z } from 'astro:content';
import { file } from 'astro/loaders';

const assetUrl = z
  .string()
  .refine(
    (val) => val.startsWith('/') || val.startsWith('https://') || val.startsWith('http://'),
    'Must be a root-relative path (e.g. /memes/foo.mp4) or an HTTP(S) URL'
  );

const memes = defineCollection({
  loader: file('src/data/memes.json'),
  schema: z.object({
    id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    title: z.object({
      zh: z.string().min(1),
      en: z.string().min(1),
    }),
    video: assetUrl.refine(value => !value.startsWith('/') || value.endsWith('.mp4'), 'Expected local .mp4 path'),
    fps: z.number().positive().optional(),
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
  }).refine(data => data.video.startsWith('/') || data.fps !== undefined, {
    message: 'Remote MP4 files require the source fps for GIF export',
    path: ['fps'],
  }),
});

export const collections = { memes };
