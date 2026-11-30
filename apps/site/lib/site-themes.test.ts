import { CONTRAST_LEVEL_NAMES, type ColorRole, type ContrastLevel } from '@windmorph/react';
import { describe, expect, it } from 'vitest';
import { SITE_THEME } from './site-themes';

/**
 * The colour roles of one mode and contrast level, read from the CSS the site ships (the
 * theme's `css`, as `theme-colors.ts` reads it): each level has a light block, then a dark one
 * (`data-mode="dark"`); the system block repeats the dark one.
 */
function schemeColors(mode: 'light' | 'dark', level: ContrastLevel): Record<ColorRole, string> {
  for (const [, selector = '', body = ''] of SITE_THEME.css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!selector.includes(`[data-contrast="${level}"]`)) continue;
    if (selector.includes('data-mode="system"')) continue;
    if (selector.includes('data-mode="dark"') !== (mode === 'dark')) continue;
    return Object.fromEntries(
      [...body.matchAll(/--md-sys-color-([a-z-]+):\s*(#[0-9a-f]{6});/gi)].map(([, role, hex]) => [
        role,
        hex,
      ]),
    ) as Record<ColorRole, string>;
  }
  throw new Error(`The site theme has no ${mode} block at ${level} contrast`);
}

/** WCAG 2.2 relative luminance of a `#rrggbb` colour. */
function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((index) => {
    const value = parseInt(hex.slice(index, index + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** Text on the role it sits on: 4.5:1 (WCAG 1.4.3). */
const TEXT_PAIRS: [ColorRole, ColorRole][] = [
  ['on-primary', 'primary'],
  ['on-primary-container', 'primary-container'],
  ['on-secondary', 'secondary'],
  ['on-secondary-container', 'secondary-container'],
  ['on-tertiary', 'tertiary'],
  ['on-tertiary-container', 'tertiary-container'],
  ['on-error', 'error'],
  ['on-error-container', 'error-container'],
  ['on-surface', 'surface'],
  ['on-surface', 'surface-container-highest'],
  ['on-surface-variant', 'surface'],
  ['on-surface-variant', 'surface-container-highest'],
  ['inverse-on-surface', 'inverse-surface'],
  ['inverse-primary', 'inverse-surface'],
];

/** A filled part (a button, a switch's track, a field's outline) on the page: 3:1 (WCAG 1.4.11). */
const SHAPE_ROLES: ColorRole[] = ['primary', 'secondary', 'tertiary', 'error', 'outline'];

/*
 * The docs site's own theme (docs/plans/site-theme.md, Checks): the logo's blue and teal keep
 * every pair readable in both modes and at every contrast level, as the built-in themes do.
 */
describe('the site theme', () => {
  for (const mode of ['light', 'dark'] as const) {
    for (const level of CONTRAST_LEVEL_NAMES) {
      const colors = schemeColors(mode, level);

      it(`keeps text readable on its role (${mode}, ${level})`, () => {
        for (const [text, background] of TEXT_PAIRS) {
          expect(
            contrast(colors[text], colors[background]),
            `${text} ${colors[text]} on ${background} ${colors[background]}`,
          ).toBeGreaterThanOrEqual(4.5);
        }
      });

      it(`keeps filled parts visible on the surface (${mode}, ${level})`, () => {
        for (const role of SHAPE_ROLES) {
          expect(
            contrast(colors[role], colors.surface),
            `${role} ${colors[role]} on surface ${colors.surface}`,
          ).toBeGreaterThanOrEqual(3);
        }
      });
    }
  }

  it('gives the logo theme its approved values (2026-10-11)', () => {
    const light = schemeColors('light', 'standard');
    const dark = schemeColors('dark', 'standard');
    expect([light.primary, light.tertiary, light.surface]).toEqual([
      '#0059b6',
      '#00675f',
      '#f7f6fb',
    ]);
    expect([dark.primary, dark.tertiary, dark.surface]).toEqual(['#81aeff', '#c5fff6', '#0d0e12']);
  });
});
