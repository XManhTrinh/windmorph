import { describe, expect, it } from 'vitest';
import {
  BUILT_IN_THEMES,
  COLOR_ROLES,
  COLOR_SPECS,
  CONTRAST_LEVEL_NAMES,
  type ThemeSeed,
} from '../tokens';
import { createTheme } from './create-theme';
import { generateThemeCss } from './css';
import { generateSchemeColors } from './scheme';

const baseline: ThemeSeed = { seed: '#6750A4', variant: 'tonal-spot' };

/** WCAG relative luminance contrast of two hex colours. */
function ratio(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe('colour spec', () => {
  it('is 2025 by default, for every built-in theme, byte for byte', () => {
    expect(COLOR_SPECS).toEqual(['2021', '2025']);
    for (const [name, seed] of Object.entries(BUILT_IN_THEMES)) {
      expect(generateThemeCss(name, { ...seed, spec: '2025' })).toBe(generateThemeCss(name, seed));
    }
  });

  it('builds the surfaces Google publishes for the baseline theme with 2021', () => {
    const dark = generateSchemeColors({ ...baseline, spec: '2021' }, true, 'standard');
    // Material Web v0.192's dark baseline surfaces (tones 6, 10, 12, 17, 22).
    expect(dark.surface).toBe('#141218');
    expect(dark['surface-container-lowest']).toBe('#0f0d13');
    expect(dark['surface-container-low']).toBe('#1d1b20');
    expect(dark['on-surface']).toBe('#e6e0e9');
  });

  it('keeps the 2025 surfaces for 2025', () => {
    const dark = generateSchemeColors({ ...baseline, spec: '2025' }, true, 'standard');
    expect(dark.surface).toBe('#0f0d12');
    expect(dark['surface-container-lowest']).toBe('#000000');
  });

  it('sets a menu further off a card in dark with 2021', () => {
    const [old, current] = (['2021', '2025'] as const).map((spec) => {
      const dark = generateSchemeColors({ ...baseline, spec }, true, 'standard');
      return ratio(dark['surface-container-high'], dark['surface-container-low']);
    });
    expect(old!).toBeGreaterThan(current!);
  });

  it('gives paler containers in light with 2021', () => {
    const light2021 = generateSchemeColors({ ...baseline, spec: '2021' }, false, 'standard');
    const light2025 = generateSchemeColors(baseline, false, 'standard');
    expect(light2021['primary-container']).toBe('#e9ddff');
    expect(light2025['primary-container']).toBe('#d4c3fd');
  });

  it('resolves every role, at every contrast level, in both modes', () => {
    for (const isDark of [false, true]) {
      for (const level of CONTRAST_LEVEL_NAMES) {
        const colors = generateSchemeColors({ ...baseline, spec: '2021' }, isDark, level);
        expect(Object.keys(colors)).toEqual([...COLOR_ROLES]);
        for (const [role, hex] of Object.entries(colors)) {
          expect(hex, role).toMatch(/^#[0-9a-f]{6}$/);
        }
      }
    }
  });

  it('follows the spec in palettes taken from a variant and in custom colours', () => {
    const seed: ThemeSeed = {
      seed: '#1877F2',
      variant: 'vibrant',
      palettes: { neutral: 'tonal-spot', neutralVariant: 'tonal-spot' },
      customColors: { success: '#0B8043' },
    };
    const a = generateSchemeColors({ ...seed, spec: '2021' }, true, 'standard');
    const b = generateSchemeColors({ ...seed, spec: '2025' }, true, 'standard');
    expect(a.surface).not.toBe(b.surface);
    expect(a['success-container']).not.toBe(b['success-container']);
    expect(a.surface).toBe(
      generateSchemeColors({ ...baseline, seed: '#1877F2', spec: '2021' }, true, 'standard')
        .surface,
    );
  });

  it('rejects an unknown spec', () => {
    expect(() =>
      generateSchemeColors(
        { ...baseline, spec: '2023' } as unknown as ThemeSeed,
        false,
        'standard',
      ),
    ).toThrow(/Unknown colour spec "2023"/);
  });

  it('is recorded on the theme definition and written to its CSS', () => {
    expect(createTheme({ name: 'acme', seed: '#6750A4' }).spec).toBe('2025');
    const theme = createTheme({
      name: 'acme',
      seed: '#6750A4',
      spec: '2021',
      contrast: 'standard',
    });
    expect(theme.spec).toBe('2021');
    expect(theme.css).toContain('--md-sys-color-surface: #141218;');
    expect(theme.css).toBe(
      generateThemeCss('acme', { ...baseline, spec: '2021' }, { contrastLevels: ['standard'] }),
    );
  });
});
