import { describe, expect, it } from 'vitest';
import { buildRssItems, MAX_RSS_ITEMS, renderRss } from '@/lib/rss';
import { playerPage, portableHtml } from '@/lib/rss-content';

describe('RSS items', () => {
  it('includes published English playlists alongside blog posts in date order', () => {
    const items = buildRssItems(
      [
        {
          id: 'en/blog-post',
          data: {
            title: 'Blog post',
            description: 'A blog post',
            publishedAt: new Date('2026-01-01'),
            author: 'Writer',
            tags: ['writing'],
            locale: 'en',
            draft: false,
          },
        },
      ] as never[],
      [
        {
          id: 'en/new-playlist',
          data: {
            title: 'New playlist',
            description: 'A playlist',
            publishedAt: new Date('2026-02-01'),
            author: 'DJ',
            tags: ['music'],
            locale: 'en',
            draft: false,
          },
        },
      ] as never[],
      [],
      { url: 'https://example.com', name: 'Steel Wagstaff' }
    );

    expect(items.map((item) => [item.title, item.link])).toEqual([
      ['New playlist', 'https://example.com/music/new-playlist/'],
      ['Blog post', 'https://example.com/blog/blog-post/'],
    ]);
  });

  it('turns a commonplace quote into a plain-text description with attribution', () => {
    const [item] = buildRssItems(
      [],
      [],
      [
        {
          id: '49175892722',
          data: {
            title: 'From "A Woman of No Importance", Oscar Wilde',
            type: 'text',
            source: 'The Commonplace',
            publishedAt: new Date('2026-03-01'),
            tags: ['respect'],
            draft: false,
            locale: 'en',
          },
          body: 'I have **nothing** to hide.\n\n*And nothing to fear.*',
        },
      ] as never[],
      { url: 'https://example.com', name: 'Steel Wagstaff' }
    );

    expect(item.description).toBe(
      'I have nothing to hide.\n\nAnd nothing to fear.\n\nvia The Commonplace'
    );
    expect(item.link).toBe('https://example.com/commonplace/49175892722/');
    expect(item.category).toBe('Commonplace');
  });

  it('appends the image url for photo entries', () => {
    const [item] = buildRssItems(
      [],
      [],
      [
        {
          id: 'photo-1',
          data: {
            title: 'A photo',
            type: 'photo',
            image: 'commonplace-media/photo.png',
            publishedAt: new Date('2026-03-01'),
            tags: [],
            draft: false,
            locale: 'en',
          },
          body: '',
        },
      ] as never[],
      { url: 'https://example.com', name: 'Steel Wagstaff' }
    );

    expect(item.description).toBe('https://media.steelwagstaff.info/commonplace-media/photo.png');
  });

  it('strips html out of the source attribution', () => {
    const [item] = buildRssItems(
      [],
      [],
      [
        {
          id: 'quoted-1',
          data: {
            title: 'A quotation',
            type: 'text',
            source: '<cite>Albert Camus, <em>The Myth of Sisyphus</em></cite>',
            publishedAt: new Date('2026-03-01'),
            tags: [],
            draft: false,
            locale: 'en',
          },
          body: 'A quote.',
        },
      ] as never[],
      { url: 'https://example.com', name: 'Steel Wagstaff' }
    );

    expect(item.description).toBe('A quote.\n\nvia Albert Camus, The Myth of Sisyphus');
  });

  it('keeps only the newest items once the cap is reached', () => {
    const posts = Array.from({ length: MAX_RSS_ITEMS + 100 }, (_, index) => ({
      id: `en/post-${index}`,
      data: {
        title: `Post ${index}`,
        description: '',
        publishedAt: new Date(2026, 0, 1 + index),
        author: 'Writer',
        tags: [],
        locale: 'en',
        draft: false,
      },
    })) as never[];

    const items = buildRssItems(posts, [], [], {
      url: 'https://example.com',
      name: 'Steel Wagstaff',
    });

    expect(items).toHaveLength(MAX_RSS_ITEMS);
    expect(items[0].title).toBe(`Post ${MAX_RSS_ITEMS + 99}`);
    expect(items[MAX_RSS_ITEMS - 1].title).toBe('Post 100');
  });

  it('adds an enclosure for audio entries only', () => {
    const items = buildRssItems(
      [],
      [],
      [
        {
          id: 'audio-1',
          data: {
            title: 'A song',
            type: 'audio',
            audioUrl: 'https://cdn.example.com/song.mp3',
            publishedAt: new Date('2026-03-01'),
            tags: [],
            draft: false,
            locale: 'en',
          },
          body: '',
        },
        {
          id: 'text-1',
          data: {
            title: 'A quote',
            type: 'text',
            publishedAt: new Date('2026-02-01'),
            tags: [],
            draft: false,
            locale: 'en',
          },
          body: 'Words.',
        },
      ] as never[],
      { url: 'https://example.com', name: 'Steel Wagstaff' }
    );

    expect(items[0].enclosure).toEqual({
      url: 'https://cdn.example.com/song.mp3',
      type: 'audio/mpeg',
    });
    expect(items[1].enclosure).toBeUndefined();
  });

  const site = { url: 'https://example.com', name: 'Steel Wagstaff' };
  const commonplace = (data: object, rest: object = {}) =>
    buildRssItems(
      [],
      [],
      [
        {
          id: 'entry',
          data: {
            type: 'text',
            publishedAt: new Date('2026-03-01'),
            tags: [],
            draft: false,
            locale: 'en',
            ...data,
          },
          body: '',
          ...rest,
        },
      ] as never[],
      site
    );

  it('leaves reposts out', () => {
    expect(commonplace({ title: 'Mine' })).toHaveLength(1);
    expect(commonplace({ title: 'Theirs', repost: { from: { name: 'blog' } } })).toEqual([]);
  });

  it('names untitled entries after their first line', () => {
    expect(commonplace({ title: 'Untitled' }, { body: 'First line\nsecond' })[0].title).toBe(
      'First line'
    );
    expect(commonplace({ title: 'Untitled', type: 'photo' })[0].title).toBe('Untitled photo');
  });

  it('gives an entry that is only a video something to open', () => {
    const [item] = commonplace({
      title: 'Song',
      type: 'video',
      videoUrl: 'https://www.youtube.com/embed/xZ1wFgyI-vs',
    });
    expect(item.content).toContain('href="https://www.youtube.com/watch?v=xZ1wFgyI-vs"');
  });
});

describe('RSS content', () => {
  it('links to the page behind a player', () => {
    expect(playerPage('//www.youtube-nocookie.com/embed/abc-1?rel=0')).toBe(
      'https://www.youtube.com/watch?v=abc-1'
    );
    expect(playerPage('https://player.vimeo.com/video/27246366')).toBe(
      'https://vimeo.com/27246366'
    );
    expect(playerPage('https://open.spotify.com/embed/track/2Sj2o7?x=1')).toBe(
      'https://open.spotify.com/track/2Sj2o7'
    );
  });

  it('makes URLs absolute and replaces players with links', () => {
    const html = portableHtml(
      '<a href="/blog">b</a><a href="//a.org/x">a</a><a href="#n">n</a><img src="/a.jpg" srcset="/b.jpg 2w"><iframe src="https://player.vimeo.com/video/1"></iframe>',
      'https://example.com/p/',
      'https://example.com'
    );
    expect(html).toBe(
      '<a href="https://example.com/blog">b</a><a href="https://a.org/x">a</a><a href="https://example.com/p/#n">n</a><img src="https://example.com/a.jpg"><a href="https://vimeo.com/1">Open player (vimeo.com)</a>'
    );
  });
});

describe('renderRss', () => {
  it('escapes text, drops control characters and dates the feed by its newest item', () => {
    const xml = renderRss(
      [
        {
          title: 'Q & A\u0008',
          link: 'https://example.com/a/',
          guid: 'https://example.com/a',
          description: '',
          content: '<p>Hi</p>',
          publishedAt: new Date('2026-03-01'),
          author: 'Steel Wagstaff',
          tags: [],
          category: 'Blog',
        },
      ],
      {
        title: 'T',
        description: 'D',
        link: 'https://example.com/',
        self: 'https://example.com/rss.xml',
      }
    );
    expect(xml).toContain('<title>Q &amp; A</title>');
    expect(xml).toContain('<content:encoded>&lt;p&gt;Hi&lt;/p&gt;</content:encoded>');
    expect(xml).toContain('<lastBuildDate>Sun, 01 Mar 2026 00:00:00 GMT</lastBuildDate>');
    expect(xml).not.toContain('<description></description>');
  });
});
