import { describe, expect, it } from 'vitest';
import { imageAttributes, imageSrcset, mediaUrl } from '@/lib/media';
import { rewriteRawHtml } from '@/lib/rehype-media';

const MEDIA = 'https://media.steelwagstaff.info';
const RESIZE = 'https://steelwagstaff.info/cdn-cgi/image';

describe('mediaUrl', () => {
  it('serves commonplace and blog media from R2, with or without a leading slash', () => {
    expect(mediaUrl('commonplace-media/1.jpg')).toBe(`${MEDIA}/commonplace-media/1.jpg`);
    expect(mediaUrl('/blog-media/a.png')).toBe(`${MEDIA}/blog-media/a.png`);
  });

  it('encodes file names once and keeps fragments', () => {
    expect(mediaUrl('/blog-media/my photo.jpg')).toBe(`${MEDIA}/blog-media/my%20photo.jpg`);
    expect(mediaUrl('/blog-media/my%20photo.jpg')).toBe(`${MEDIA}/blog-media/my%20photo.jpg`);
    expect(mediaUrl('/blog-media/winter.pdf#page=3')).toBe(`${MEDIA}/blog-media/winter.pdf#page=3`);
  });

  it('leaves other paths and absolute URLs alone', () => {
    expect(mediaUrl('/steel_wagstaff.jpg')).toBe('/steel_wagstaff.jpg');
    expect(mediaUrl('https://example.com/blog-media/a.jpg')).toBe(
      'https://example.com/blog-media/a.jpg'
    );
  });
});

describe('imageSrcset', () => {
  it('builds resized versions of R2 images', () => {
    expect(imageSrcset('/commonplace-media/1.jpg')).toBe(
      `${RESIZE}/width=320,quality=75,format=auto/${MEDIA}/commonplace-media/1.jpg 320w, ` +
        `${RESIZE}/width=640,quality=75,format=auto/${MEDIA}/commonplace-media/1.jpg 640w, ` +
        `${RESIZE}/width=1280,quality=75,format=auto/${MEDIA}/commonplace-media/1.jpg 1280w`
    );
  });

  it('skips files Cloudflare should not resize', () => {
    expect(imageSrcset('/blog-media/animated.gif')).toBeUndefined();
    expect(imageSrcset('/blog-media/paper.pdf')).toBeUndefined();
    expect(imageSrcset('https://example.com/a.jpg')).toBeUndefined();
    expect(imageSrcset(`${MEDIA}.example.com/blog-media/a.jpg`)).toBeUndefined();
  });

  it('resizes Sanity images with its own CDN parameters', () => {
    const sanity = 'https://cdn.sanity.io/images/p1/production/abc-1200x800.jpg';
    expect(imageSrcset(sanity)).toBe(
      [320, 640, 1280].map((w) => `${sanity}?w=${w}&q=75&auto=format&fit=max ${w}w`).join(', ')
    );
  });

  it('falls back to the original when there is no srcset', () => {
    expect(imageAttributes('/blog-media/animated.gif')).toEqual({
      src: `${MEDIA}/blog-media/animated.gif`,
    });
  });
});

describe('rewriteRawHtml', () => {
  it('replaces stale srcsets and adds lazy loading to media images', () => {
    const html = rewriteRawHtml(
      '<img src="/blog-media/a.jpg" srcset="/_optimized-images/blog-media/a-640.webp 640w" alt="A">'
    );
    expect(html).not.toContain('_optimized-images');
    expect(html).toContain(
      `src="${RESIZE}/width=1280,quality=75,format=auto/${MEDIA}/blog-media/a.jpg"`
    );
    expect(html).toContain('srcset="');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('alt="A"');
  });

  it('points media links at R2 and leaves other markup alone', () => {
    expect(rewriteRawHtml('<a href="/blog-media/a.pdf">PDF</a>')).toBe(
      `<a href="${MEDIA}/blog-media/a.pdf">PDF</a>`
    );
    const other = '<img src="https://example.com/x.jpg"><a href="/about">About</a>';
    expect(rewriteRawHtml(other)).toBe(other);
  });
});
