import { describe, expect, it, vi } from 'vitest';
import {
  createBlogPostSchema,
  createBreadcrumbSchema,
  createFAQSchema,
  createPersonSchema,
} from '@/lib/schema';

vi.mock('@/config/site.config', () => ({
  default: {
    name: 'Test Site',
    author: 'Test Author',
    authorImage: '/me.jpg',
    url: 'https://example.com',
    branding: { logo: {} },
  },
}));

describe('createPersonSchema', () => {
  it('describes the author from the site config', () => {
    expect(createPersonSchema()).toMatchObject({
      '@type': 'Person',
      name: 'Test Author',
      jobTitle: 'Web Developer',
      image: 'https://example.com/me.jpg',
      address: { addressLocality: 'Eugene', addressRegion: 'OR', addressCountry: 'US' },
    });
  });
});

describe('createBlogPostSchema', () => {
  const post = {
    title: 'A post',
    description: 'About something',
    url: 'https://example.com/blog/a-post',
    image: 'https://example.com/a.jpg',
    datePublished: new Date('2026-01-02'),
    author: { name: 'Steel' },
  };

  it('describes the post and its author', () => {
    expect(createBlogPostSchema(post)).toMatchObject({
      '@type': 'BlogPosting',
      headline: 'A post',
      image: 'https://example.com/a.jpg',
      author: { '@type': 'Person', name: 'Steel' },
      publisher: { name: 'Test Site' },
    });
  });

  it('uses the publication date until the post is updated', () => {
    expect(createBlogPostSchema(post)).toMatchObject({ dateModified: '2026-01-02T00:00:00.000Z' });
    expect(createBlogPostSchema({ ...post, dateModified: new Date('2026-03-04') })).toMatchObject({
      dateModified: '2026-03-04T00:00:00.000Z',
    });
  });
});

describe('list schemas', () => {
  it('numbers breadcrumbs from one', () => {
    const schema = createBreadcrumbSchema([
      { name: 'Home', url: 'https://example.com' },
      { name: 'Blog', url: 'https://example.com/blog' },
    ]);
    expect(schema).toMatchObject({
      itemListElement: [
        { position: 1, name: 'Home' },
        { position: 2, name: 'Blog', item: 'https://example.com/blog' },
      ],
    });
  });

  it('pairs each question with its answer', () => {
    expect(createFAQSchema([{ question: 'Why?', answer: 'Because.' }])).toMatchObject({
      mainEntity: [{ name: 'Why?', acceptedAnswer: { text: 'Because.' } }],
    });
  });
});
