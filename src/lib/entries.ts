/** Helpers shared by the pages that list blog, music and podcast entries. */

interface DatedEntry {
  data: { publishedAt: Date };
}

/** Collection filter: English entries that aren't drafts. */
export function isPublished({ data }: { data: { locale: string; draft: boolean } }): boolean {
  return data.locale === 'en' && !data.draft;
}

/** Sort order that puts the newest entry first. */
export function newestFirst(a: DatedEntry, b: DatedEntry): number {
  return b.data.publishedAt.getTime() - a.data.publishedAt.getTime();
}

/** The URL slug for an entry id: `en/my-post` becomes `my-post`. */
export function entrySlug(id: string): string {
  return id.replace(/^en\//, '');
}

/** The page for an entry, such as `/music/my-playlist`. */
export function entryUrl(entry: { collection: string; id: string }): string {
  return `/${entry.collection}/${entrySlug(entry.id)}`;
}
