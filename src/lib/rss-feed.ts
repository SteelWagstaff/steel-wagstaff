/** The site's RSS feeds: one for everything, and one each for the blog, playlists and the commonplace. */
import { getCollection } from 'astro:content';
import siteConfig from '@/config/site.config';
import { RSS_FEEDS, type RssFeedName } from '@/config/rss.config';
import { buildRssItems, renderRss } from '@/lib/rss';

export async function rssResponse(name: RssFeedName, site: URL | undefined): Promise<Response> {
  const url = (site?.toString() ?? siteConfig.url).replace(/\/+$/, '');
  const feed = RSS_FEEDS[name];
  const has = (collection: string) => (feed.collections as readonly string[]).includes(collection);

  const [posts, playlists, commonplace] = await Promise.all([
    has('blog') ? getCollection('blog') : [],
    has('music') ? getCollection('music') : [],
    has('commonplace') ? getCollection('commonplace') : [],
  ]);

  const items = buildRssItems(
    posts,
    playlists,
    commonplace,
    { url, name: siteConfig.name },
    feed.limit
  );
  const xml = renderRss(items, {
    title: feed.title,
    description: feed.description,
    link: `${url}${feed.page}`,
    self: `${url}${feed.href}`,
  });

  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
