/**
 * Published blog posts and commonplace entries from both sources: the Markdown
 * collections and, when a Sanity project is configured, Sanity. Sanity
 * documents are converted to the collection shape (see sanity/lib/normalize),
 * so callers treat every entry the same way.
 *
 * Without PUBLIC_SANITY_PROJECT_ID nothing is fetched and only Markdown content
 * is returned.
 */
import { getCollection } from 'astro:content';
import { loadQuery } from '@/sanity/lib/load-query';
import {
  mergeBlogEntries,
  mergeCommonplaceEntries,
  normalizeSanityCommonplace,
  normalizeSanityPost,
  type BlogEntry,
  type CommonplaceEntry,
} from '@/sanity/lib/normalize';
import { publishedCommonplaceQuery, publishedPostsQuery } from '@/sanity/lib/queries';
import type { SanityCommonplaceEntry, SanityImage, SanityPost } from '@/sanity/lib/types';
import { urlForImage } from '@/sanity/lib/url-for-image';

const sanityEnabled = Boolean(import.meta.env.PUBLIC_SANITY_PROJECT_ID);
const imageUrl = (image: SanityImage) => urlForImage(image).url();

let blogEntries: Promise<BlogEntry[]> | undefined;
let commonplaceEntries: Promise<CommonplaceEntry[]> | undefined;

async function loadBlogEntries(): Promise<BlogEntry[]> {
  const local = await getCollection('blog', ({ data }) => data.locale === 'en' && !data.draft);
  if (!sanityEnabled) return mergeBlogEntries(local, []);

  const { data } = await loadQuery<SanityPost[]>({ query: publishedPostsQuery });
  return mergeBlogEntries(
    local,
    data.map((post) => normalizeSanityPost(post, imageUrl))
  );
}

async function loadCommonplaceEntries(): Promise<CommonplaceEntry[]> {
  const local = await getCollection(
    'commonplace',
    ({ data }) => data.locale === 'en' && !data.draft
  );
  if (!sanityEnabled) return mergeCommonplaceEntries(local, []);

  const { data } = await loadQuery<SanityCommonplaceEntry[]>({
    query: publishedCommonplaceQuery,
  });
  return mergeCommonplaceEntries(
    local,
    data.map((entry) => normalizeSanityCommonplace(entry, imageUrl))
  );
}

// Builds load each list once for all pages; the dev server reloads every time
// so edits show up.
const cacheable = !import.meta.env.DEV;

/** Published English blog posts, newest first. */
export function getBlogEntries(): Promise<BlogEntry[]> {
  if (!cacheable) return loadBlogEntries();
  return (blogEntries ??= loadBlogEntries());
}

/** Published English commonplace entries, newest first. */
export function getCommonplaceEntries(): Promise<CommonplaceEntry[]> {
  if (!cacheable) return loadCommonplaceEntries();
  return (commonplaceEntries ??= loadCommonplaceEntries());
}
