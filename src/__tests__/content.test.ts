import fs from 'node:fs';
import path from 'node:path';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { describe, expect, it } from 'vitest';

const root = path.resolve(__dirname, '../content/music');
const posts = fs
  .readdirSync(root, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.mdx?$/.test(file))
  .map((file) => ({
    file,
    data: parseFrontmatter(fs.readFileSync(path.join(root, file), 'utf8')).frontmatter,
  }));

/** Groups of files that share the same value for a frontmatter field. */
function duplicates(field: string): string[][] {
  const files = new Map<string, string[]>();
  for (const { file, data } of posts) {
    const value = data[field];
    if (value) files.set(String(value), [...(files.get(String(value)) ?? []), file]);
  }
  return [...files.values()].filter((group) => group.length > 1);
}

describe('music posts', () => {
  it('are found', () => {
    expect(posts.length).toBeGreaterThan(200);
  });

  // A post copied as a starting point is easy to publish half-edited.
  it('have unique titles', () => {
    expect(duplicates('title')).toEqual([]);
  });

  it('embed different Spotify playlists', () => {
    expect(duplicates('spotifyEmbedId')).toEqual([]);
  });

  it('have complete Spotify playlist IDs', () => {
    const incomplete = posts
      .filter(({ data }) => data.spotifyEmbedId)
      .filter(({ data }) => !/^[a-zA-Z0-9]{22}$/.test(String(data.spotifyEmbedId)))
      .map(({ file }) => file);
    expect(incomplete).toEqual([]);
  });
});

describe('all content', () => {
  it('has no garbled links such as https:s://', () => {
    const content = path.resolve(__dirname, '../content');
    const garbled = fs
      .readdirSync(content, { recursive: true, encoding: 'utf8' })
      .filter((file) => /\.mdx?$/.test(file))
      .filter((file) =>
        /https?:[a-z]*:+[a-z:]*\/\//.test(fs.readFileSync(path.join(content, file), 'utf8'))
      );
    expect(garbled).toEqual([]);
  });
});

describe('commonplace posts', () => {
  // Archive previews only show a player for `audioEmbedUrl`; a URL left in the
  // body appears there as plain text.
  it('set audioEmbedUrl instead of leaving a bare Spotify URL in the body', () => {
    const commonplace = path.resolve(__dirname, '../content/commonplace');
    const bare = fs
      .readdirSync(commonplace, { recursive: true, encoding: 'utf8' })
      .filter((file) => /\.mdx?$/.test(file))
      .filter((file) =>
        /^\s*(<?https?:\/\/open\.spotify\.com\/|spotify:)\S+\s*$/m.test(
          fs.readFileSync(path.join(commonplace, file), 'utf8')
        )
      );
    expect(bare).toEqual([]);
  });
});
