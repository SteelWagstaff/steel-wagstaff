/**
 * The last part of a commonplace entry's URL.
 *
 * Files are named `2026/2026-09-27-po-campo.md`. The folder and date are only
 * there for finding them, so that file is served at `/commonplace/po-campo`. A
 * `slug` in the frontmatter wins: posts imported from Tumblr use one to keep
 * their original numeric address.
 */
export function commonplaceId(file: string, slug?: unknown): string {
  if (slug) return String(slug);
  return file
    .replace(/^.*\//, '')
    .replace(/\.mdx?$/, '')
    .replace(/^\d{4}-\d{2}-\d{2}-/, '');
}
