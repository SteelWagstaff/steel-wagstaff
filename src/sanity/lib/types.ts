import type { PortableTextBlock } from '@portabletext/types';

/** An image field as Sanity returns it. */
export interface SanityImage {
  asset: { _ref: string; _type?: string };
  alt?: string;
}

/** A `post` document from the published-posts query. */
export interface SanityPost {
  _id: string;
  title: string;
  slug: { current: string };
  description?: string;
  publishedAt: string;
  updatedAt?: string;
  author?: string;
  tags?: string[];
  image?: SanityImage;
  imageAlt?: string;
  body?: PortableTextBlock[];
  locale?: string;
  draft?: boolean;
}

/** A `commonplaceEntry` document from the published-commonplace query. */
export interface SanityCommonplaceEntry {
  _id: string;
  title?: string;
  type: 'text' | 'photo' | 'video' | 'audio';
  publishedAt: string;
  tags?: string[];
  content?: PortableTextBlock[] | string;
  image?: SanityImage;
  imageAlt?: string;
  videoUrl?: string;
  audioUrl?: string;
  source?: string;
  locale?: string;
  draft?: boolean;
}
