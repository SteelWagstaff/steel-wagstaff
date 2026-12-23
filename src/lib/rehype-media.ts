/**
 * Rehype plugin that serves images and media links in Markdown bodies from R2,
 * with Cloudflare-resized versions for images.
 *
 * Content refers to media by site paths (`/commonplace-media/…`,
 * `/podcast-media/…`). Images written as Markdown arrive here as elements; images
 * written as inline HTML arrive as raw strings, because Astro parses raw HTML
 * only after user plugins run, so both forms are handled.
 */
import { visit } from 'unist-util-visit';
import type { Element, Root } from 'hast';
import { imageAttributes, mediaUrl } from './media';

const CONTENT_SIZES = '(max-width: 768px) 100vw, 768px';
const MEDIA_PATH = /^\.?\/?(commonplace|blog|music|podcast)-media\//;

const escapeAttribute = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

function rewriteImage(node: Element): void {
  const src = node.properties.src;
  if (typeof src !== 'string' || !MEDIA_PATH.test(src)) return;

  const image = imageAttributes(src);
  node.properties.src = image.src;
  if (image.srcset) {
    node.properties.srcSet = image.srcset;
    node.properties.sizes = CONTENT_SIZES;
  }
  node.properties.loading ??= 'lazy';
  node.properties.decoding ??= 'async';
}

function rewriteLink(node: Element): void {
  const href = node.properties.href;
  if (typeof href === 'string' && MEDIA_PATH.test(href)) node.properties.href = mediaUrl(href);
}

/** The same rewrites, applied to a string of raw HTML. */
export function rewriteRawHtml(html: string): string {
  return html
    .replace(/<img\b[^>]*>/gi, (tag) => {
      const match = tag.match(/\ssrc=(["'])([^"']+)\1/i);
      if (!match || !MEDIA_PATH.test(match[2])) return tag;

      // Drop any srcset/sizes the content carries: older posts point them at
      // locally generated copies that no longer exist.
      const image = imageAttributes(match[2]);
      tag = tag.replace(/\s(srcset|sizes)=(["'])[^"']*\2/gi, '');
      let extra = '';
      if (image.srcset) {
        extra += ` srcset="${escapeAttribute(image.srcset)}" sizes="${CONTENT_SIZES}"`;
      }
      if (!/\sloading=/i.test(tag)) extra += ' loading="lazy"';
      if (!/\sdecoding=/i.test(tag)) extra += ' decoding="async"';

      return tag.replace(match[0], ` src="${escapeAttribute(image.src)}"${extra}`);
    })
    .replace(/(\shref=)(["'])([^"']+)\2/gi, (attribute, name, quote, href) =>
      MEDIA_PATH.test(href)
        ? `${name}${quote}${escapeAttribute(mediaUrl(href))}${quote}`
        : attribute
    );
}

export function rehypeMedia() {
  return (tree: Root) => {
    visit(tree, (node) => {
      if (node.type === 'element') {
        if (node.tagName === 'img') rewriteImage(node);
        else if (node.tagName === 'a') rewriteLink(node);
      } else if ((node as { type: string }).type === 'raw') {
        // `raw` nodes come from remark-rehype's allowDangerousHtml, outside hast's types.
        const raw = node as unknown as { value: string };
        raw.value = rewriteRawHtml(raw.value);
      }
    });
  };
}
