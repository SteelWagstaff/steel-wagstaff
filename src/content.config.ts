import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { commonplaceId } from './lib/commonplace-id';

// Artwork in the given R2 folder. See "Images and Media" in the README.
const artworkIn = (folder: string) =>
  z.string().regex(new RegExp(`^/${folder}/.+\\.(jpe?g|png|webp|avif|gif)$`, 'i'), {
    message: `Use an image path like /${folder}/photo.jpg`,
  });

// Blog collection with Content Layer API
const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: () =>
    z.object({
      title: z.string().max(300),
      description: z.string().max(500),
      publishedAt: z.coerce.date(),
      updatedAt: z.coerce.date().optional(),
      author: z.string().default('Team'),
      image: z
        .string()
        .transform((value) =>
          value.startsWith('./images/') ? `/blog-media/${value.slice('./images/'.length)}` : value
        )
        .optional(),
      imageAlt: z.string().optional(),
      tags: z.array(z.string()).default([]),
      svgSlug: z.string().optional(),
      draft: z.boolean().default(false),
      featured: z.boolean().default(false),
      locale: z.enum(['en', 'es', 'fr']).default('en'),
    }),
});

// Authors collection
const authors = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/authors' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      bio: z.string(),
      avatar: image().optional(),
      social: z
        .object({
          twitter: z.string().optional(),
          github: z.string().optional(),
          linkedin: z.string().optional(),
        })
        .optional(),
    }),
});

// FAQs collection (for JSON-LD FAQ schema)
const faqs = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/faqs' }),
  schema: z.object({
    question: z.string(),
    answer: z.string(),
    category: z.string().optional(),
    order: z.number().default(0),
    locale: z.enum(['en', 'es', 'fr']).default('en'),
  }),
});

// Stack collection — one MDX file per tool, editable like blog posts
const stack = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/stack' }),
  schema: z.object({
    name: z.string(),
    description: z.string(),
    version: z.string(),
    url: z.url(),
    icon: z.string(), // icon name, e.g. 'brand-astro'
    colorOklch: z.string(), // OKLCH params, e.g. '62.5% 0.22 38'
    order: z.number().default(0),
  }),
});

// Music collection — Spotify playlists and compilations
const music = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/music' }),
  schema: z.object({
    title: z.string().max(100),
    description: z.string().max(500).optional(),
    publishedAt: z.coerce.date(),
    author: z.string().default('Steel Wagstaff'),
    spotifyUrl: z.url().optional(),
    spotifyEmbedId: z.string().optional(),
    audioUrl: z.union([z.url(), z.string().startsWith('/')]).optional(),
    // For episodes split across multiple audio files (e.g. Part 1/Part 2)
    audioUrls: z.array(z.union([z.url(), z.string().startsWith('/')])).optional(),
    podcast: z.string().optional(),
    episode: z.number().optional(),
    image: artworkIn('music-media').optional(),
    imageAlt: z.string().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    locale: z.enum(['en', 'es', 'fr']).default('en'),
  }),
});

// Podcasts collection — Episodes from Off the Chain and Theme Songs
const podcasts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/podcasts' }),
  schema: z.object({
    title: z.string().max(200),
    description: z.string().max(5000).optional(),
    publishedAt: z.coerce.date(),
    author: z.string().default('Steel Wagstaff'),
    podcast: z.string(), // "Off the Chain" or "Theme Songs"
    season: z.number().optional(),
    episode: z.number().optional(),
    audioUrl: z.union([z.url(), z.string().startsWith('/')]).optional(),
    duration: z.string().optional(),
    image: artworkIn('podcast-media').optional(),
    imageAlt: z.string().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    locale: z.enum(['en', 'es', 'fr']).default('en'),
  }),
});

// A Tumblr blog. The URL is left out when the post no longer exists.
const tumblrBlog = z.object({ name: z.string(), url: z.url().optional() });

// Commonplace collection — Quotations, photos, videos, and audio from tumblr
const commonplace = defineCollection({
  loader: glob({
    pattern: '**/*.{md,mdx}',
    base: './src/content/commonplace',
    generateId: ({ entry, data }) => commonplaceId(entry, data.slug),
  }),
  schema: z.object({
    slug: z.string().optional(), // Fixes the URL; without it, the file name decides
    title: z.string().max(300).optional(),
    type: z.enum(['photo', 'video', 'audio', 'text']),
    content: z.string().optional(),
    source: z.string().optional(),
    image: z.string().optional(), // For photos - URL string, not asset import
    imageAlt: z.string().optional(),
    link: z.url().optional(), // Page the entry is about, or where its image came from
    // For reposts: the blog it came from, and the original poster if that was someone else
    repost: z.object({ from: tumblrBlog, original: tumblrBlog.optional() }).optional(),
    audioUrl: z.string().optional(), // For audio files
    audioEmbedUrl: z.url().optional(), // For Spotify and SoundCloud players
    videoUrl: z.string().optional(), // For videos
    unavailable: z.boolean().default(false), // The video or audio is gone for good
    publishedAt: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    locale: z.enum(['en', 'es', 'fr']).default('en'),
  }),
});

export const collections = {
  blog,
  authors,
  faqs,
  stack,
  music,
  podcasts,
  commonplace,
};
