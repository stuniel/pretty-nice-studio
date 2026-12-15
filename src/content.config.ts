import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

import { LAYOUT_NAMES } from './lib/layouts'

// Photo fields hold the photo's URL in the site's R2 bucket (what the editor at /admin/
// writes), or its key in the bucket, e.g. `sessions/Jane_Doe/JD_0101.jpg`. See src/lib/images.ts.
const photo = z.string().min(1)
// The editor saves an image field left empty as '' (e.g. the second slot of a one-photo row).
const optionalPhoto = z.preprocess(v => (v === '' ? null : v), photo.nullish())

const sessions = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/sessions' }),
  schema: z.object({
    templateKey: z.literal('session').optional(),
    title: z.string(),
    session: z.string().regex(/^[A-Za-z0-9_-]+$/, 'use only letters, digits, _ and - (it becomes the URL)'),
    date: z.coerce.date().optional(),
    // Order on the home page slider, and of the next/prev links.
    position: z.number(),
    info: z.array(z.object({ role: z.string(), name: z.string() })).default([]),
    cover: photo,
    // The rows of the session page. Without them, rows are made from `photos`.
    views: z.array(z.object({
      type: z.union([z.enum(LAYOUT_NAMES), z.number().int()]),
      first: optionalPhoto,
      second: optionalPhoto,
      description: z.string().nullish(),
    })).optional(),
    photos: z.array(photo).optional(),
    tags: z.array(z.string()).optional(),
  }).refine(data => data.views?.length || data.photos?.length, {
    message: 'a session needs `views` (rows) or `photos`',
  }),
})

const pages = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    photo: optionalPhoto,
  }),
})

export const collections = { sessions, pages }
