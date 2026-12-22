/**
 * Turns Sanity documents into the same shape as the Markdown collection
 * entries, so every page, feed and helper that reads `entry.data` works for
 * both. What Markdown can't express goes alongside: the Portable Text body in
 * `portableText`, rendered by the detail pages instead of `render(entry)`.
 *
 * Kept free of `astro:content` and `sanity:client` so it can be unit tested;
 * the caller supplies how an image becomes a URL.
 */
import type { CollectionEntry } from 'astro:content';
import type { PortableTextBlock } from '@portabletext/types';
import { portableTextToPlainText } from '@/lib/portable-text';
import type { SanityCommonplaceEntry, SanityImage, SanityPost } from './types';

export type BlogEntry = CollectionEntry<'blog'> & { portableText?: PortableTextBlock[] };
export type CommonplaceEntry = CollectionEntry<'commonplace'> & {
  portableText?: PortableTextBlock[];
};

export type ImageUrl = (image: SanityImage) => string;

export function normalizeSanityPost(post: SanityPost, imageUrl: ImageUrl): BlogEntry {
  const body = post.body ?? [];
  return {
    id: `en/${post.slug.current}`,
    collection: 'blog',
    body: portableTextToPlainText(body),
    portableText: body,
    data: {
      title: post.title,
      description: post.description ?? '',
      publishedAt: new Date(post.publishedAt),
      updatedAt: post.updatedAt ? new Date(post.updatedAt) : undefined,
      author: post.author ?? 'Team',
      image: post.image?.asset ? imageUrl(post.image) : undefined,
      imageAlt: post.imageAlt ?? post.image?.alt,
      tags: post.tags ?? [],
      draft: false,
      featured: false,
      locale: 'en',
    },
  };
}

export function normalizeSanityCommonplace(
  entry: SanityCommonplaceEntry,
  imageUrl: ImageUrl
): CommonplaceEntry {
  const portableText = Array.isArray(entry.content) ? entry.content : undefined;
  const text =
    typeof entry.content === 'string' ? entry.content : portableTextToPlainText(portableText);
  return {
    id: entry._id,
    collection: 'commonplace',
    body: text,
    portableText,
    data: {
      title: entry.title,
      type: entry.type,
      content: text || undefined,
      source: entry.source,
      image: entry.image?.asset ? imageUrl(entry.image) : undefined,
      imageAlt: entry.imageAlt ?? entry.image?.alt,
      audioUrl: entry.audioUrl,
      videoUrl: entry.videoUrl,
      publishedAt: new Date(entry.publishedAt),
      tags: entry.tags ?? [],
      draft: false,
      locale: 'en',
    },
  };
}

/** The URL slug of a blog entry (its id without the locale folder). */
export const blogSlug = (entry: { id: string }) => entry.id.replace(/^en\//, '');

/**
 * Local and Sanity posts in one list, newest first. A local post wins when
 * both use the same slug.
 */
export function mergeBlogEntries(local: BlogEntry[], sanity: BlogEntry[]): BlogEntry[] {
  const localSlugs = new Set(local.map(blogSlug));
  const unique = sanity.filter((entry) => {
    if (!localSlugs.has(blogSlug(entry))) return true;
    console.warn(
      `Skipping Sanity post "${blogSlug(entry)}": a local blog post already uses that slug.`
    );
    return false;
  });
  return [...local, ...unique].sort(
    (a, b) => b.data.publishedAt.valueOf() - a.data.publishedAt.valueOf()
  );
}

/** Local and Sanity commonplace entries in one list, newest first. */
export function mergeCommonplaceEntries(
  local: CommonplaceEntry[],
  sanity: CommonplaceEntry[]
): CommonplaceEntry[] {
  return [...local, ...sanity].sort(
    (a, b) => b.data.publishedAt.valueOf() - a.data.publishedAt.valueOf()
  );
}
