import { describe, expect, it } from 'vitest';
import { portableTextToPlainText } from '@/lib/portable-text';

const block = (...texts: string[]) => ({
  _type: 'block',
  children: texts.map((text) => ({ _type: 'span', text })),
});

describe('portableTextToPlainText', () => {
  it('joins spans as written and separates blocks with blank lines', () => {
    expect(
      portableTextToPlainText([block('A first ', 'paragraph', '.'), block('A second one.')])
    ).toBe('A first paragraph.\n\nA second one.');
  });

  it('skips non-text blocks and handles missing values', () => {
    expect(
      portableTextToPlainText([{ _type: 'image', asset: { _ref: 'x' } }, block('Text.')] as never)
    ).toBe('Text.');
    expect(portableTextToPlainText(undefined)).toBe('');
  });
});
