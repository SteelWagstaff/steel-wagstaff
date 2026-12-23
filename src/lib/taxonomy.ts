export type TaxonomySection = 'radio';
export type TaxonomyKind = 'tag' | 'grouping';

export interface TaxonomyDescriptor {
  slug: string;
  label: string;
  description: string;
  section: TaxonomySection;
  kind: TaxonomyKind;
}

export interface TaxonomyEntry {
  id: string;
  data: {
    tags: string[];
    podcast?: string;
  };
}

interface RadioTaxonomyDescriptor extends TaxonomyDescriptor {
  kind: TaxonomyKind;
}

/** The groups on the Radio + Podcasts page. `href` is the full listing for each. */
const RADIO_GROUPINGS = [
  {
    slug: 'playlists',
    label: 'Playlists',
    description: 'Curated playlists of favorite tracks.',
    href: '/music/playlists',
  },
  {
    slug: 'mixtapes',
    label: 'Mixtapes',
    description: 'Mixtapes made as gifts for family and friends.',
    href: '/music/mixtapes',
  },
  {
    slug: 'steels-magnolias',
    label: "Steel's Magnolias",
    description: "Episodes from Steel Wagstaff's former WSUM radio show.",
    href: '/steels-magnolias',
  },
  {
    slug: 'off-the-chain',
    label: 'Off the Chain',
    description: 'Episodes from the Off the Chain podcast.',
    href: '/off-the-chain',
  },
  {
    slug: 'theme-songs',
    label: 'Theme Songs',
    description: 'Episodes from the Theme Songs podcast.',
    href: '/theme-songs',
  },
] as const;

export type RadioGrouping = (typeof RADIO_GROUPINGS)[number];

function groupingSlug(entry: TaxonomyEntry): string {
  if (entry.id.includes('show-')) return 'steels-magnolias';
  if (entry.data.podcast) return slugifyTaxonomyLabel(entry.data.podcast);
  const isMixtape = entry.data.tags.some((tag) => slugifyTaxonomyLabel(tag) === 'mixtape');
  return isMixtape ? 'mixtapes' : 'playlists';
}

/** The one group an entry belongs to, or undefined for an unknown podcast. */
export function getRadioGrouping(entry: TaxonomyEntry): RadioGrouping | undefined {
  const slug = groupingSlug(entry);
  return RADIO_GROUPINGS.find((grouping) => grouping.slug === slug);
}

export function slugifyTaxonomyLabel(label: string): string {
  return label
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[']/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getRadioTaxonomies(
  music: TaxonomyEntry[],
  podcasts: TaxonomyEntry[]
): RadioTaxonomyDescriptor[] {
  const descriptors = new Map<string, RadioTaxonomyDescriptor>();

  for (const entry of [...music, ...podcasts]) {
    for (const tag of entry.data.tags) {
      const slug = slugifyTaxonomyLabel(tag);
      if (slug && !descriptors.has(slug)) {
        descriptors.set(slug, {
          slug,
          label: tag,
          description: `Radio and podcast entries tagged ${tag}.`,
          section: 'radio',
          kind: 'tag',
        });
      }
    }
  }

  for (const grouping of RADIO_GROUPINGS) {
    if ([...music, ...podcasts].some((entry) => getRadioGrouping(entry) === grouping)) {
      descriptors.set(grouping.slug, {
        slug: grouping.slug,
        label: grouping.label,
        description: grouping.description,
        section: 'radio',
        kind: 'grouping',
      });
    }
  }

  return [...descriptors.values()].sort((a, b) => a.label.localeCompare(b.label));
}

export function matchesRadioTaxonomy(entry: TaxonomyEntry, taxonomy: TaxonomyDescriptor): boolean {
  if (taxonomy.kind === 'tag') {
    return entry.data.tags.some((tag) => slugifyTaxonomyLabel(tag) === taxonomy.slug);
  }

  return getRadioGrouping(entry)?.slug === taxonomy.slug;
}
