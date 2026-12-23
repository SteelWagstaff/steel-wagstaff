import type { Root } from 'mdast';
import { describe, expect, it } from 'vitest';
import { remarkSpotifyEmbed } from '@/lib/remark-spotify-embed';
import { detectSpotifyType, extractSpotifyId, parseSpotifyUrl } from '@/lib/spotify';

const ID = '2n5pkTzRWrDAtkVBaJKcNp';

describe('extractSpotifyId', () => {
  it.each([
    `https://open.spotify.com/playlist/${ID}`,
    `https://open.spotify.com/playlist/${ID}?si=abc123`,
    `https://open.spotify.com/user/steel/playlist/${ID}`,
    `https://open.spotify.com/album/${ID}`,
    `spotify:track:${ID}`,
    ID,
  ])('finds the id in %s', (input) => {
    expect(extractSpotifyId(input)).toBe(ID);
  });

  it('returns null when there is no id', () => {
    expect(extractSpotifyId('')).toBeNull();
    expect(extractSpotifyId('https://example.com/playlist/abc')).toBeNull();
  });
});

describe('Spotify types', () => {
  it('detects playlists, albums and tracks', () => {
    expect(detectSpotifyType(`spotify:playlist:${ID}`)).toBe('playlist');
    expect(detectSpotifyType(`https://open.spotify.com/album/${ID}`)).toBe('album');
    expect(detectSpotifyType(`https://open.spotify.com/track/${ID}`)).toBe('track');
    expect(detectSpotifyType(ID)).toBeNull();
  });

  it('treats a bare id as a playlist', () => {
    expect(parseSpotifyUrl(ID)).toEqual({ id: ID, type: 'playlist' });
  });
});

describe('remarkSpotifyEmbed', () => {
  const run = (value: string) => {
    const tree: Root = {
      type: 'root',
      children: [{ type: 'paragraph', children: [{ type: 'text', value }] }],
    };
    remarkSpotifyEmbed()(tree);
    return tree.children[0];
  };

  it('replaces a Spotify URL on its own line with a player', () => {
    const node = run(`https://open.spotify.com/album/${ID}`);
    expect(node).toMatchObject({
      type: 'html',
      value: expect.stringContaining(`src="https://open.spotify.com/embed/album/${ID}"`),
    });
  });

  it('keeps a sentence that contains a Spotify link', () => {
    const url = `https://open.spotify.com/album/${ID}`;
    const tree: Root = {
      type: 'root',
      children: [
        {
          type: 'paragraph',
          children: [
            { type: 'text', value: 'From ' },
            { type: 'link', url, children: [{ type: 'text', value: 'this album' }] },
          ],
        },
      ],
    };
    remarkSpotifyEmbed()(tree);
    expect(tree.children[0].type).toBe('paragraph');
  });

  it('leaves other paragraphs alone', () => {
    expect(run('I found this on Spotify.').type).toBe('paragraph');
    expect(run('https://example.com/playlist/abc').type).toBe('paragraph');
  });
});
