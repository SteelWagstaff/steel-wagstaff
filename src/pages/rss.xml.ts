import { getCollection } from 'astro:content';
import { getBlogEntries, getCommonplaceEntries } from '@/lib/content';
import type { APIContext } from 'astro';
import siteConfig from '@/config/site.config';
import { buildRssItems } from '@/lib/rss';

/**
 * Escapes XML special characters
 */
function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Formats a date to RFC-822 format for RSS
 */
function formatRfc822Date(date: Date): string {
  return date.toUTCString();
}

export async function GET(context: APIContext) {
  const [posts, playlists, commonplace] = await Promise.all([
    getBlogEntries(),
    getCollection('music'),
    getCommonplaceEntries(),
  ]);

  const site = context.site?.toString() ?? siteConfig.url;
  const siteUrl = site.endsWith('/') ? site.slice(0, -1) : site;

  const items = buildRssItems(posts, playlists, commonplace, {
    url: siteUrl,
    name: siteConfig.name,
  })
    .map((item) => {
      const categories = [item.category, ...item.tags]
        .map((tag) => `<category>${escapeXml(tag)}</category>`)
        .join('\n        ');

      const enclosure = item.enclosure
        ? `\n      <enclosure url="${escapeXml(item.enclosure.url)}" type="${
            item.enclosure.type
          }" length="0" />`
        : '';

      return `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${item.link}</link>
      <guid>${item.link}</guid>
      <description>${escapeXml(item.description)}</description>
      <pubDate>${formatRfc822Date(item.publishedAt)}</pubDate>
      <author>${escapeXml(item.author)}</author>${enclosure}
      ${categories}
    </item>`;
    })
    .join('\n');

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(siteConfig.name)}</title>
    <description>${escapeXml(siteConfig.description)}</description>
    <link>${siteUrl}</link>
    <atom:link href="${siteUrl}/rss.xml" rel="self" type="application/rss+xml"/>
    <language>en-us</language>
    <lastBuildDate>${formatRfc822Date(new Date())}</lastBuildDate>
${items}
  </channel>
</rss>`;

  return new Response(rss, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
}
