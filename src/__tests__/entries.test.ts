import { describe, expect, it } from 'vitest';
import { entrySlug, entryUrl, isPublished, newestFirst } from '@/lib/entries';

describe('isPublished', () => {
  it('keeps English entries that are not drafts', () => {
    expect(isPublished({ data: { locale: 'en', draft: false } })).toBe(true);
    expect(isPublished({ data: { locale: 'en', draft: true } })).toBe(false);
    expect(isPublished({ data: { locale: 'es', draft: false } })).toBe(false);
  });
});

describe('newestFirst', () => {
  it('sorts by publication date, newest first', () => {
    const entries = ['2026-10-01', '2026-12-01', '2025-01-01'].map((date) => ({
      data: { publishedAt: new Date(date) },
    }));
    const sorted = entries.sort(newestFirst).map((entry) => entry.data.publishedAt.toISOString());
    expect(sorted.map((date) => date.slice(0, 10))).toEqual([
      '2026-12-01',
      '2026-10-01',
      '2025-01-01',
    ]);
  });
});

describe('entry URLs', () => {
  it('drops only the leading locale folder', () => {
    expect(entrySlug('en/october-2026')).toBe('october-2026');
    expect(entrySlug('en/seven/eight')).toBe('seven/eight');
    expect(entrySlug('open/road')).toBe('open/road');
  });

  it('builds the page URL from the collection', () => {
    expect(entryUrl({ collection: 'music', id: 'en/october-2026' })).toBe('/music/october-2026');
  });
});
