import {
  CONTRAST_LEVEL_NAMES,
  DEFAULT_COLOR_SPEC,
  type ColorSpec,
  type ContrastLevel,
  type CustomColorName,
  type SchemeVariant,
  type ThemePalettes,
} from '../tokens/color';
import { assertThemeName, generateThemeCss } from './css';

export interface CreateThemeOptions {
  /** Theme name used in `data-theme`. Lowercase kebab-case, e.g. `"acme"`. */
  name: string;
  /** Seed colour as hex, e.g. `"#0B57D0"`. */
  seed: string;
  /** Colour scheme variant. Defaults to `"tonal-spot"`. */
  variant?: SchemeVariant;
  /**
   * Takes some of the scheme's palettes from elsewhere: another variant of the same seed, or
   * a hex colour. `{ neutral: 'tonal-spot', neutralVariant: 'tonal-spot' }` gives vivid
   * accents on calm surfaces; `{ tertiary: '#00A07A' }` sets a brand's own tertiary colour.
   */
  palettes?: ThemePalettes;
  /**
   * The success and warning colours (docs/plans/custom-colors.md); each defaults to a green
   * and an amber. Only hue and chroma matter: the tones follow M3's error roles.
   */
  customColors?: Partial<Record<CustomColorName, `#${string}`>>;
  /** Turns the custom colours' hues toward the seed, as Material Theme Builder does. @default true */
  harmonize?: boolean;
  /** Contrast level(s) to generate. Defaults to all three. */
  contrast?: ContrastLevel | readonly ContrastLevel[];
  /**
   * The M3 colour spec to build the scheme with. `"2025"` is today's; `"2021"` is the
   * earlier mapping that Google's published baseline tokens use (Material Web, Android's
   * `tokens.xml`): dark surfaces at tones 6, 10, 12, 17 and 22 instead of 4, 6, 9, 12 and
   * 15, and paler containers. Each theme carries its own CSS, so themes of both specs can
   * share an app.
   * @default "2025"
   */
  spec?: ColorSpec;
}

/** A generated colour theme, ready to pass to `ThemeProvider`'s `themes` prop. */
export interface ThemeDefinition {
  name: string;
  seed: string;
  variant: SchemeVariant;
  palettes: ThemePalettes;
  customColors: Partial<Record<CustomColorName, `#${string}`>>;
  harmonize: boolean;
  contrast: readonly ContrastLevel[];
  /** The colour spec the theme was built with. */
  spec: ColorSpec;
  /** Light, dark and system-mode CSS for each contrast level. */
  css: string;
}

/**
 * Generates a custom colour theme from a seed colour, with the M3 2025 colour spec unless
 * `spec` says `"2021"`.
 * Works at runtime and on the server; for static sites prefer the CLI, which writes
 * the same CSS to a file.
 *
 * @example
 * const acme = createTheme({ name: 'acme', seed: '#0B57D0' });
 * <ThemeProvider themes={['baseline', acme]} defaultTheme="acme">…</ThemeProvider>
 *
 * // Vivid accents on calm, nearly neutral surfaces.
 * createTheme({
 *   name: 'blue',
 *   seed: '#1877F2',
 *   variant: 'vibrant',
 *   palettes: { neutral: 'tonal-spot', neutralVariant: 'tonal-spot' },
 * });
 *
 * // Surfaces and containers as in Google's published baseline tokens.
 * createTheme({ name: 'baseline-2021', seed: '#6750A4', spec: '2021' });
 *
 * // A brand's own status colours, at their exact hues.
 * createTheme({ name: 'shop', seed: '#0B57D0', customColors: { success: '#0B8043' }, harmonize: false });
 */
export function createTheme({
  name,
  seed,
  variant = 'tonal-spot',
  palettes = {},
  customColors = {},
  harmonize = true,
  contrast = CONTRAST_LEVEL_NAMES,
  spec = DEFAULT_COLOR_SPEC,
}: CreateThemeOptions): ThemeDefinition {
  assertThemeName(name);
  const contrastLevels: readonly ContrastLevel[] =
    typeof contrast === 'string' ? [contrast] : contrast;
  return {
    name,
    seed,
    variant,
    palettes,
    customColors,
    harmonize,
    contrast: contrastLevels,
    spec,
    css: generateThemeCss(
      name,
      { seed, variant, palettes, customColors, harmonize, spec },
      { contrastLevels },
    ),
  };
}
