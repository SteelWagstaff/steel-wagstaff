/**
 * Image and media URLs.
 *
 * Commonplace and blog media live in R2, served at MEDIA_ORIGIN under the same
 * paths they once had in public/ (`/commonplace-media/…`, `/blog-media/…`), so
 * content can keep referring to them by those paths. Other images stay in
 * public/.
 *
 * Responsive sizes come from Cloudflare Image Transformations on the site's
 * zone: `/cdn-cgi/image/<options>/<source>` resizes on the fly (each width is a
 * separate transformation against the monthly allowance) and picks AVIF or
 * WebP per browser, so no resized copies are generated or stored.
 *
 * Images uploaded to Sanity are resized by Sanity's own image CDN instead.
 */

export const SITE_ORIGIN = 'https://steelwagstaff.info';
export const MEDIA_ORIGIN = 'https://media.steelwagstaff.info';
export const IMAGE_WIDTHS = [320, 640, 1280] as const;

const REMOTE_FOLDERS = ['commonplace-media/', 'blog-media/'];
const RESIZABLE = /\.(jpe?g|png|webp|avif)$/i;

/** Splits a path into its clean form (no leading slash) and any ?query or #hash. */
function splitPath(src: string): { path: string; suffix: string } {
  const index = src.search(/[?#]/);
  const path = index === -1 ? src : src.slice(0, index);
  return { path: path.replace(/^\.?\/+/, ''), suffix: index === -1 ? '' : src.slice(index) };
}

function isRemote(path: string): boolean {
  return REMOTE_FOLDERS.some((folder) => path.startsWith(folder));
}

/** Percent-encodes each path segment once, leaving existing escapes alone. */
function encodePath(path: string): string {
  return path
    .split('/')
    .map((segment) => {
      try {
        return encodeURIComponent(decodeURIComponent(segment));
      } catch {
        return encodeURIComponent(segment);
      }
    })
    .join('/');
}

/**
 * The URL a media path is served from: R2 for commonplace and blog media, the
 * path itself for anything else (local files, absolute URLs, data URIs).
 */
export function mediaUrl(src: string): string {
  if (/^[a-z][a-z0-9+.-]*:/i.test(src) || src.startsWith('//')) return src;
  const { path, suffix } = splitPath(src);
  if (!isRemote(path)) return src;
  return `${MEDIA_ORIGIN}/${encodePath(path)}${suffix}`;
}

/** The absolute URL Cloudflare should resize, or undefined if it can't be resized. */
function resizeSource(src: string): string | undefined {
  const url = mediaUrl(src);
  // Compare with the trailing slash so a host like media.steelwagstaff.info.example.com
  // doesn't count as ours.
  if (url.startsWith(`${MEDIA_ORIGIN}/`))
    return RESIZABLE.test(url.split(/[?#]/, 1)[0]) ? url : undefined;
  if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('//')) return undefined;

  // A file in public/: resize the copy the live site serves. In development
  // that copy may not exist yet, so leave local images unresized there.
  if (import.meta.env?.DEV) return undefined;
  const { path } = splitPath(url);
  return RESIZABLE.test(path) ? `${SITE_ORIGIN}/${encodePath(path)}` : undefined;
}

/** Images uploaded to Sanity, which its CDN resizes from URL parameters. */
const SANITY_IMAGES = 'https://cdn.sanity.io/images/';

/** A resized URL for the image at the given width. */
export function resizedImageUrl(src: string, width: number): string | undefined {
  if (src.startsWith(SANITY_IMAGES)) {
    return `${src.split(/[?#]/, 1)[0]}?w=${width}&q=75&auto=format&fit=max`;
  }
  const source = resizeSource(src);
  return source && `${SITE_ORIGIN}/cdn-cgi/image/width=${width},quality=75,format=auto/${source}`;
}

/** A srcset of resized versions, or undefined if the image can't be resized. */
export function imageSrcset(src: string): string | undefined {
  if (!src.startsWith(SANITY_IMAGES) && !resizeSource(src)) return undefined;
  return IMAGE_WIDTHS.map((width) => `${resizedImageUrl(src, width)} ${width}w`).join(', ');
}

/**
 * `src` and `srcset` for an image: the larger resized version as the fallback
 * `src`, or the original when it can't be resized.
 */
export function imageAttributes(src: string): { src: string; srcset?: string } {
  const srcset = imageSrcset(src);
  return srcset
    ? { src: resizedImageUrl(src, IMAGE_WIDTHS[IMAGE_WIDTHS.length - 1])!, srcset }
    : { src: mediaUrl(src) };
}
