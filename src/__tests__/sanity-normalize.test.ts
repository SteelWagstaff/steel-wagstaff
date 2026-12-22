import { describe, expect, it, vi } from 'vitest';
import {
  blogSlug,
  mergeBlogEntries,
  mergeCommonplaceEntries,
  normalizeSanityCommonplace,
  normalizeSanityPost,
  type BlogEntry,
  type CommonplaceEntry,
} from '@/sanity/lib/normalize';

const image = { asset: { _ref: 'image-example-1200x800-jpg' }, alt: 'Example image' };
const imageUrl = () => 'https://cdn.sanity.io/images/p1/production/example-1200x800.jpg';
const paragraph = (text: string) => ({
  _type: 'block',
  _key: text,
  children: [{ _type: 'span', _key: `${text}-span`, text, marks: [] }],
  markDefs: [],
  style: 'normal',
});

describe('normalizeSanityPost', () => {
  it('produces a blog collection entry', () => {
    const body = [paragraph('Hello there.')];
    const post = normalizeSanityPost(
      {
        _id: 'post-1',
        title: 'A Sanity post',
        slug: { current: 'a-sanity-post' },
        description: 'Description',
        publishedAt: '2026-09-24T12:00:00.000Z',
        author: 'Steel',
        tags: ['notes'],
        image,
        body,
      },
      imageUrl
    );

    expect(post.id).toBe('en/a-sanity-post');
    expect(blogSlug(post)).toBe('a-sanity-post');
    expect(post.collection).toBe('blog');
    expect(post.body).toBe('Hello there.');
    expect(post.portableText).toBe(body);
    expect(post.data).toMatchObject({
      title: 'A Sanity post',
      description: 'Description',
      author: 'Steel',
      tags: ['notes'],
      image: imageUrl(),
      imageAlt: 'Example image',
      locale: 'en',
      draft: false,
      featured: false,
    });
    expect(post.data.publishedAt).toEqual(new Date('2026-09-24T12:00:00.000Z'));
  });

  it('fills the collection defaults for optional fields', () => {
    const post = normalizeSanityPost(
      {
        _id: 'post-2',
        title: 'Minimal post',
        slug: { current: 'minimal-post' },
        publishedAt: '2026-09-24T12:00:00.000Z',
      },
      imageUrl
    );

    expect(post.data).toMatchObject({ description: '', author: 'Team', tags: [] });
    expect(post.data.image).toBeUndefined();
    expect(post.portableText).toEqual([]);
  });
});

describe('normalizeSanityCommonplace', () => {
  it('keeps media fields and turns Portable Text into preview text', () => {
    const content = [paragraph('A line worth keeping.')];
    const entry = normalizeSanityCommonplace(
      {
        _id: 'commonplace-1',
        title: 'A video note',
        type: 'video',
        publishedAt: '2026-09-24T12:00:00.000Z',
        tags: ['video'],
        content,
        videoUrl: 'https://www.youtube.com/embed/example',
        source: 'Example source',
      },
      imageUrl
    );

    expect(entry.id).toBe('commonplace-1');
    expect(entry.portableText).toBe(content);
    expect(entry.data).toMatchObject({
      type: 'video',
      content: 'A line worth keeping.',
      videoUrl: 'https://www.youtube.com/embed/example',
      source: 'Example source',
      tags: ['video'],
    });
  });

  it('accepts plain-string content', () => {
    const entry = normalizeSanityCommonplace(
      { _id: 'c2', type: 'text', publishedAt: '2026-09-24T12:00:00.000Z', content: 'Plain.' },
      imageUrl
    );
    expect(entry.portableText).toBeUndefined();
    expect(entry.data.content).toBe('Plain.');
  });
});

const blogEntry = (slug: string, date: string, title = slug) =>
  ({
    id: `en/${slug}`,
    collection: 'blog',
    data: { title, publishedAt: new Date(date) },
  }) as unknown as BlogEntry;

describe('mergeBlogEntries', () => {
  it('keeps the local post when slugs collide', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const result = mergeBlogEntries(
      [blogEntry('example', '2026-01-01', 'Local')],
      [blogEntry('example', '2026-02-01', 'Sanity')]
    );
    expect(result.map((post) => post.data.title)).toEqual(['Local']);
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  it('returns both sources newest first', () => {
    const result = mergeBlogEntries(
      [blogEntry('older', '2025-01-01')],
      [blogEntry('newer', '2026-01-01')]
    );
    expect(result.map(blogSlug)).toEqual(['newer', 'older']);
  });
});

describe('mergeCommonplaceEntries', () => {
  it('interleaves both sources newest first', () => {
    const entry = (id: string, date: string) =>
      ({ id, data: { publishedAt: new Date(date) } }) as unknown as CommonplaceEntry;
    const result = mergeCommonplaceEntries(
      [entry('local-old', '2025-01-01')],
      [entry('sanity-new', '2026-01-01'), entry('sanity-mid', '2025-06-01')]
    );
    expect(result.map((item) => item.id)).toEqual(['sanity-new', 'sanity-mid', 'local-old']);
  });
});
