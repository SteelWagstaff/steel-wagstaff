import type { CollectionEntry } from 'astro:content';
import { buildCommonplaceText } from '@/lib/commonplace-preview';
import { commonplaceTitle } from '@/lib/commonplace';
import { entrySlug, isPublished } from '@/lib/entries';
import { mediaUrl } from '@/lib/media';
import { absoluteUrl, blogContent, commonplaceContent, playlistContent } from '@/lib/rss-content';

export interface RssEnclosure {
  url: string;
  type: string;
}

export interface RssItem {
  title: string;
  link: string;
  /** Stays the same for good: a reader shows an item again if this changes. */
  guid: string;
  /** Plain-text summary. */
  description: string;
  /** The whole entry, as HTML. */
  content: string;
  publishedAt: Date;
  author: string;
  tags: string[];
  category: 'Blog' | 'Playlist' | 'Commonplace';
  enclosure?: RssEnclosure;
}

/** Longest excerpt we will put in a feed description. */
const MAX_EXCERPT_LENGTH = 400;

/** Longest attribution we will put in a feed description. */
const MAX_ATTRIBUTION_LENGTH = 200;

/** Newest items kept in each feed. Readers keep older ones they have already seen. */
export const MAX_RSS_ITEMS = 50;

/** Longest title made from an untitled entry's text. */
const MAX_TITLE_LENGTH = 80;

const AUDIO_MIME_TYPES: Record<string, string> = {
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  mp4: 'audio/mp4',
  aac: 'audio/aac',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  opus: 'audio/ogg',
  wav: 'audio/wav',
  flac: 'audio/flac',
};

const truncate = (value: string, limit: number) =>
  value.length <= limit ? value : `${value.slice(0, limit).replace(/\s+\S*$/, '')}…`;

/**
 * A few entries pasted a whole HTML block into `source`; feeds want plain text.
 */
const plainSource = (value: string) =>
  value
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Enclosure for an audio entry. The audio lives on third-party hosts, so the
 * type can only be guessed from the extension; redirect URLs like Bandcamp's
 * have none and are skipped.
 */
function audioEnclosure(url: string | undefined): RssEnclosure | undefined {
  if (!url) return undefined;

  const path = url.split('?')[0].split('#')[0];
  const type = AUDIO_MIME_TYPES[path.slice(path.lastIndexOf('.') + 1).toLowerCase()];

  return type ? { url, type } : undefined;
}

function commonplaceDescription(entry: CollectionEntry<'commonplace'>, siteUrl: string): string {
  const { content, source, type, image } = entry.data;
  const parts: string[] = [];

  const excerpt = buildCommonplaceText(content || entry.body || '');
  if (excerpt) parts.push(truncate(excerpt, MAX_EXCERPT_LENGTH));

  const attribution = source ? plainSource(source) : '';
  if (attribution) parts.push(`via ${truncate(attribution, MAX_ATTRIBUTION_LENGTH)}`);

  // The image itself is in the item's content, so its URL only stands in for a missing summary.
  if (parts.length === 0 && type === 'photo' && image) {
    parts.push(absoluteUrl(mediaUrl(image), siteUrl));
  }

  return parts.join('\n\n');
}

/** The entry's title, or the start of its text when it was never given one. */
function commonplaceItemTitle(entry: CollectionEntry<'commonplace'>): string {
  const title = commonplaceTitle(entry.data.title);
  if (title && title.toLowerCase() !== 'untitled') return title;

  const firstLine = buildCommonplaceText(entry.data.content || entry.body || '', 1).split('\n')[0];
  return truncate(firstLine, MAX_TITLE_LENGTH) || `Untitled ${entry.data.type}`;
}

export function buildRssItems(
  posts: CollectionEntry<'blog'>[],
  playlists: CollectionEntry<'music'>[],
  commonplace: CollectionEntry<'commonplace'>[],
  site: { url: string; name: string }
): RssItem[] {
  const siteUrl = site.url;

  const blogItems = posts.filter(isPublished).map((post): RssItem => {
    const link = `${siteUrl}/blog/${entrySlug(post.id)}/`;
    return {
      title: post.data.title,
      link,
      guid: link,
      description: post.data.description,
      content: blogContent(post, link, siteUrl),
      publishedAt: post.data.publishedAt,
      author: site.name,
      tags: post.data.tags,
      category: 'Blog',
    };
  });

  const playlistItems = playlists.filter(isPublished).map((playlist): RssItem => {
    const guid = `${siteUrl}/music/${entrySlug(playlist.id)}`;
    const link = `${guid}/`;
    return {
      title: playlist.data.title,
      link,
      guid,
      description: playlist.data.description ?? '',
      content: playlistContent(playlist, link, siteUrl),
      publishedAt: playlist.data.publishedAt,
      author: site.name,
      tags: playlist.data.tags,
      category: 'Playlist',
    };
  });

  // Reposts are other people's posts, so they stay on the site and out of the feeds.
  const commonplaceItems = commonplace
    .filter((entry) => isPublished(entry) && !entry.data.repost)
    .map((entry): RssItem => {
      const link = `${siteUrl}/commonplace/${entry.id}/`;
      return {
        title: commonplaceItemTitle(entry),
        link,
        guid: link,
        description: commonplaceDescription(entry, siteUrl),
        content: commonplaceContent(entry, link, siteUrl),
        publishedAt: entry.data.publishedAt,
        author: site.name,
        tags: entry.data.tags,
        category: 'Commonplace',
        enclosure: audioEnclosure(entry.data.audioUrl),
      };
    });

  return [...blogItems, ...playlistItems, ...commonplaceItems]
    .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime())
    .slice(0, MAX_RSS_ITEMS);
}

export interface RssChannel {
  title: string;
  description: string;
  link: string;
  /** The feed's own address. */
  self: string;
}

/** Escapes text for XML, dropping the control characters XML can't hold. */
const escapeXml = (text: string): string =>
  text
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

function renderItem(item: RssItem): string {
  const lines = [
    `<title>${escapeXml(item.title)}</title>`,
    `<link>${escapeXml(item.link)}</link>`,
    `<guid>${escapeXml(item.guid)}</guid>`,
    item.description && `<description>${escapeXml(item.description)}</description>`,
    item.content && `<content:encoded>${escapeXml(item.content)}</content:encoded>`,
    `<pubDate>${item.publishedAt.toUTCString()}</pubDate>`,
    `<dc:creator>${escapeXml(item.author)}</dc:creator>`,
    item.enclosure &&
      `<enclosure url="${escapeXml(item.enclosure.url)}" type="${item.enclosure.type}" length="0" />`,
    ...[item.category, ...item.tags].map((tag) => `<category>${escapeXml(tag)}</category>`),
  ];
  return `    <item>\n${lines
    .filter(Boolean)
    .map((line) => `      ${line}`)
    .join('\n')}\n    </item>`;
}

export function renderRss(items: RssItem[], channel: RssChannel): string {
  // The newest item's date, not today's, so a deploy that changes nothing here
  // leaves the feed identical and readers don't download it again.
  const updated =
    items[0] && `<lastBuildDate>${items[0].publishedAt.toUTCString()}</lastBuildDate>`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escapeXml(channel.title)}</title>
    <description>${escapeXml(channel.description)}</description>
    <link>${escapeXml(channel.link)}</link>
    <atom:link href="${escapeXml(channel.self)}" rel="self" type="application/rss+xml"/>
    <language>en-us</language>
    ${updated ?? ''}
${items.map(renderItem).join('\n')}
  </channel>
</rss>
`;
}
