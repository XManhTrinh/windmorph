import { describe, expect, it } from 'vitest';
import { padsInline } from './pads-inline';

describe('padsInline', () => {
  it.each([
    'p-0',
    'px-4',
    'ps-2',
    'pe-[12px]',
    'pl-4',
    'pr-4',
    'p-(--gap)',
    'md:px-4',
    'hover:md:ps-4',
    '!px-4',
    'px-4!',
    '[padding-inline:4px]',
    '[padding:0]',
    'md:[padding-inline-start:4px]',
    'w-full px-4 text-start',
  ])('%s pads the sides', (className) => {
    expect(padsInline(className)).toBe(true);
  });

  it.each([
    undefined,
    '',
    'py-4',
    'pt-2 pb-2',
    'w-[320px]',
    'place-items-center',
    'pointer-events-none',
    'mx-4',
    '[padding-top:4px]',
    'data-[slot=p]:mt-2',
  ])('%s leaves the sides', (className) => {
    expect(padsInline(className)).toBe(false);
  });
});
