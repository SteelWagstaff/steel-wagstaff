/** Builds the HTML of a feed item from what an entry's own page shows. */
import type { CollectionEntry } from 'astro:content';
import { linkHost, renderCommonplaceSource } from '@/lib/commonplace';
import { MEDIA_ORIGIN, mediaUrl, resizedImageUrl } from '@/lib/media';

const IMAGE_WIDTH = 1280;

const escapeHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const absoluteUrl = (url: string, siteUrl: string): string =>
  /^https?:\/\//i.test(url) ? url : `${siteUrl}/${url.replace(/^\/+/, '')}`;

const YOUTUBE_EMBED = /youtube(?:-nocookie)?\.com\/embed\/(?!videoseries)([\w-]+)/;

/** The page to open for an embedded player: a watch page rather than a bare player. */
export function playerPage(embed: string): string {
  const url = embed.replace(/^\/\//, 'https://');

  const youtube = url.match(YOUTUBE_EMBED);
  if (youtube) return `https://www.youtube.com/watch?v=${youtube[1]}`;

  const vimeo = url.match(/player\.vimeo\.com\/video\/(\d+)/);
  if (vimeo) return `https://vimeo.com/${vimeo[1]}`;

  const spotify = url.match(/open\.spotify\.com\/embed\/(\w+\/\w+)/);
  if (spotify) return `https://open.spotify.com/${spotify[1]}`;

  return url;
}

/** Feed readers drop embedded players, so link to them, with a still for YouTube. */
function playerLink(embed: string, label: string, siteUrl: string): string {
  const page = playerPage(absoluteUrl(embed.replace(/^\/\//, 'https://'), siteUrl));
  const youtube = embed.match(YOUTUBE_EMBED);
  const still = youtube
    ? `<img src="https://i.ytimg.com/vi/${youtube[1]}/hqdefault.jpg" alt=""><br>`
    : '';
  const host = URL.canParse(page) ? ` (${linkHost(page)})` : '';
  return `<a href="${escapeHtml(page)}">${still}${label}${host}</a>`;
}

/** Makes a rendered body work away from the site: absolute URLs and no players. */
export function portableHtml(html: string, pageUrl: string, siteUrl: string): string {
  return html
    .replace(/<img\b[^>]*>/gi, (tag) => tag.replace(/\s(?:srcset|sizes)=(["'])[^"']*\1/gi, ''))
    .replace(
      /<iframe\b[^>]*?\ssrc=(["'])(.*?)\1[^>]*>(?:[\s\S]*?<\/iframe>)?/gi,
      (_tag, _quote, src: string) => playerLink(src.replace(/&amp;/g, '&'), 'Open player', siteUrl)
    )
    .replace(/(\s(?:src|href)=["'])\/\//gi, '$1https://')
    .replace(/(\s(?:src|href)=["'])\/(?!\/)/gi, `$1${siteUrl}/`)
    .replace(/(\shref=["'])#/gi, `$1${pageUrl}#`);
}

function imageHtml(image: string, alt: string, siteUrl: string): string {
  // Only R2 images are sure to be resizable: the rest may be local or third party.
  const original = absoluteUrl(mediaUrl(image), siteUrl);
  const src = original.startsWith(`${MEDIA_ORIGIN}/`)
    ? (resizedImageUrl(image, IMAGE_WIDTH) ?? original)
    : original;
  return `<p><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}"></p>`;
}

type Entry = CollectionEntry<'blog'> | CollectionEntry<'music'> | CollectionEntry<'commonplace'>;

const bodyHtml = (entry: Entry, pageUrl: string, siteUrl: string): string =>
  portableHtml(entry.rendered?.html ?? '', pageUrl, siteUrl);

export function blogContent(
  entry: CollectionEntry<'blog'>,
  pageUrl: string,
  siteUrl: string
): string {
  const { data } = entry;
  return [
    data.image && imageHtml(data.image, data.imageAlt ?? '', siteUrl),
    bodyHtml(entry, pageUrl, siteUrl),
  ]
    .filter(Boolean)
    .join('\n');
}

export function playlistContent(
  entry: CollectionEntry<'music'>,
  pageUrl: string,
  siteUrl: string
): string {
  const { data } = entry;
  const spotify =
    data.spotifyUrl ||
    (data.spotifyEmbedId && `https://open.spotify.com/playlist/${data.spotifyEmbedId}`);
  return [
    data.image && imageHtml(data.image, data.imageAlt ?? '', siteUrl),
    bodyHtml(entry, pageUrl, siteUrl) ||
      (data.description && `<p>${escapeHtml(data.description)}</p>`),
    spotify && `<p>${playerLink(spotify, 'Listen to the playlist', siteUrl)}</p>`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function commonplaceContent(
  entry: CollectionEntry<'commonplace'>,
  pageUrl: string,
  siteUrl: string
): string {
  const { type, image, imageAlt, videoUrl, audioUrl, audioEmbedUrl, link, source } = entry.data;
  const audio = audioEmbedUrl ?? audioUrl;
  return [
    type === 'photo' && image && imageHtml(image, imageAlt ?? '', siteUrl),
    type === 'video' && videoUrl && `<p>${playerLink(videoUrl, 'Watch the video', siteUrl)}</p>`,
    type === 'audio' && audio && `<p>${playerLink(audio, 'Listen', siteUrl)}</p>`,
    bodyHtml(entry, pageUrl, siteUrl),
    source && `<p>via ${renderCommonplaceSource(source)}</p>`,
    link &&
      `<p><a href="${escapeHtml(link)}">${type === 'photo' ? 'Image source' : 'Read more'}: ${escapeHtml(linkHost(link))}</a></p>`,
  ]
    .filter(Boolean)
    .join('\n');
}
