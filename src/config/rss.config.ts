import siteConfig from './site.config';

/** The RSS feeds, the collections each one carries, and how many of the newest items it keeps. */
export const RSS_FEEDS = {
  all: {
    title: siteConfig.name,
    description: siteConfig.description,
    href: '/rss.xml',
    page: '/',
    collections: ['blog', 'music', 'commonplace'],
    limit: 200,
  },
  blog: {
    title: `${siteConfig.name}: Blog`,
    description: `Blog posts from ${siteConfig.name}.`,
    href: '/blog/rss.xml',
    page: '/blog/',
    collections: ['blog'],
    limit: 50,
  },
  music: {
    title: `${siteConfig.name}: Playlists`,
    description: `Playlists and mixtapes by ${siteConfig.name}.`,
    href: '/music/rss.xml',
    page: '/music/',
    collections: ['music'],
    limit: 100,
  },
  commonplace: {
    title: `${siteConfig.name}: The Commonplace`,
    description: `Quotations, images, songs and videos collected by ${siteConfig.name}.`,
    href: '/commonplace/rss.xml',
    page: '/commonplace/',
    collections: ['commonplace'],
    limit: 250,
  },
} as const;

export type RssFeedName = keyof typeof RSS_FEEDS;
