import fs from 'node:fs';
import path from 'node:path';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { describe, expect, it } from 'vitest';
import { commonplaceId } from '@/lib/commonplace-id';

const root = path.resolve(__dirname, '../content/commonplace');
const entries = fs
  .readdirSync(root, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.mdx?$/.test(file))
  .map((file) => {
    const { slug, publishedAt } = parseFrontmatter(
      fs.readFileSync(path.join(root, file), 'utf8')
    ).frontmatter;
    return { file, slug, id: commonplaceId(file, slug), date: new Date(publishedAt) };
  });

describe('commonplaceId', () => {
  it('drops the folder, date and extension', () => {
    expect(commonplaceId('2026/2026-09-27-po-campo.md')).toBe('po-campo');
  });

  it('prefers a slug', () => {
    expect(commonplaceId('2014/2014-10-14-tony.md', '100022650277')).toBe('100022650277');
  });
});

describe('commonplace files', () => {
  it('are found', () => {
    expect(entries.length).toBeGreaterThan(1000);
  });

  it('are named year/date-name, using the published date', () => {
    const misnamed = entries.filter(({ file, date }) => {
      const day = date.toISOString().slice(0, 10);
      const name = file.split(path.sep).join('/');
      return !(
        name.startsWith(`${day.slice(0, 4)}/${day}-`) &&
        /^[a-z0-9]+(-[a-z0-9]+)*\.mdx?$/.test(name.slice(16))
      );
    });
    expect(misnamed.map(({ file }) => file)).toEqual([]);
  });

  // Unquoted, YAML reads a long Tumblr number as a rounded number.
  it('quote their slugs', () => {
    const unquoted = entries.filter(({ slug }) => slug !== undefined && typeof slug !== 'string');
    expect(unquoted.map(({ file }) => file)).toEqual([]);
  });

  it('each have their own URL', () => {
    const files = new Map<string, string>();
    const clashes: string[][] = [];
    for (const { id, file } of entries) {
      const other = files.get(id);
      if (other) clashes.push([other, file]);
      files.set(id, file);
    }
    expect(clashes).toEqual([]);
  });

  it('avoid the names of the archive pages', () => {
    expect(entries.filter(({ id }) => ['page', 'tag', 'type'].includes(id))).toEqual([]);
  });
});
