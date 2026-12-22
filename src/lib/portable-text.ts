import type { PortableTextBlock } from '@portabletext/types';

/**
 * The readable text of a Portable Text body: each block's spans joined as
 * written (they carry their own spacing), blocks separated by blank lines so
 * previews keep paragraph and line structure.
 */
export function portableTextToPlainText(value: PortableTextBlock[] | undefined): string {
  if (!value) return '';

  return value
    .map((block) =>
      (Array.isArray(block.children) ? block.children : [])
        .map((child) => ('text' in child && typeof child.text === 'string' ? child.text : ''))
        .join('')
        .replace(/[ \t]+/g, ' ')
        .trim()
    )
    .filter(Boolean)
    .join('\n\n');
}
