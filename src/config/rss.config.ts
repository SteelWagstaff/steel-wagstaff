import siteConfig from './site.config';

/** The RSS feeds, and the collections each one carries. */
export const RSS_FEEDS = {
  all: {
    title: siteConfig.name,
    description: siteConfig.description,
    href: '/rss.xml',
    page: '/',
    collections: ['blog', 'music', 'commonplace'],
  },
  blog: {
    title: `${siteConfig.name}: Blog`,
    description: `Blog posts from ${siteConfig.name}.`,
    href: '/blog/rss.xml',
    page: '/blog/',
    collections: ['blog'],
  },
  commonplace: {
    title: `${siteConfig.name}: The Commonplace`,
    description: `Quotations, images, songs and videos collected by ${siteConfig.name}.`,
    href: '/commonplace/rss.xml',
    page: '/commonplace/',
    collections: ['commonplace'],
  },
} as const;

export type RssFeedName = keyof typeof RSS_FEEDS;
