// @vitest-environment node
import { compile } from '@tailwindcss/node';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import { generateTailwindThemeCss, generateTokensCss } from './lib/token-css';

const base = fileURLToPath(new URL('../src/styles/', import.meta.url));

async function build(candidates: string[]) {
  const compiler = await compile(`@import 'tailwindcss';\n@import './styles.css';`, {
    base,
    onDependency: () => {},
  });
  return compiler.build(candidates);
}

/** The declarations of the first rule whose selector contains `selector`. */
function rule(css: string, selector: string): string {
  const start = css.indexOf(selector);
  if (start === -1) throw new Error(`No rule for ${selector}`);
  let depth = 0;
  let i = css.indexOf('{', start);
  const from = i;
  for (; i < css.length; i++) {
    if (css[i] === '{') depth++;
    if (css[i] === '}' && --depth === 0) break;
  }
  return css.slice(from, i + 1);
}

describe('styles.css', () => {
  let css: string;

  beforeAll(async () => {
    css = await build([
      'bg-primary',
      'text-on-surface',
      'text-body-large',
      'font-brand',
      'rounded-corner-full',
      'shadow-elevation-3',
      'ease-m3-spatial-fast',
      'duration-m3-spatial-fast',
      'medium:bg-primary',
      'dark:bg-surface',
      'state-layer',
      'focus-ring',
      'focus-ring-inset',
    ]);
  });

  it('maps utilities to M3 system tokens', () => {
    expect(rule(css, '.bg-primary')).toContain('background-color: var(--md-sys-color-primary)');
    expect(rule(css, '.text-on-surface')).toContain('color: var(--md-sys-color-on-surface)');
    const body = rule(css, '.text-body-large');
    expect(body).toContain('var(--md-sys-typescale-body-large-size)');
    expect(body).toContain('var(--md-sys-typescale-body-large-line-height)');
    expect(body).toContain('var(--md-sys-typescale-body-large-tracking)');
    expect(body).toContain('var(--md-sys-typescale-body-large-weight)');
    expect(rule(css, '.rounded-corner-full')).toContain('var(--md-sys-shape-corner-full)');
    expect(rule(css, '.shadow-elevation-3')).toContain('var(--md-sys-elevation-level-3)');
    expect(rule(css, '.ease-m3-spatial-fast')).toContain(
      'var(--md-sys-motion-spring-spatial-fast-easing)',
    );
    expect(rule(css, '.duration-m3-spatial-fast')).toContain(
      'var(--md-sys-motion-spring-spatial-fast-duration)',
    );
  });

  it("registers every opacity the state layer paints as the element's own", () => {
    // Inherited, an open chip's or menu button's layer was painted by the controls inside it too.
    const read = new Set(rule(css, '.state-layer').match(/--m3-\w+-opacity/g));
    expect([...read].sort()).toEqual([
      '--m3-open-opacity',
      '--m3-ripple-opacity',
      '--m3-state-opacity',
    ]);
    for (const name of read) {
      const registered = rule(css, `@property ${name} `);
      expect(registered).toMatch(/syntax: ["']<number>["']/);
      expect(registered).toContain('inherits: false');
      expect(registered).toMatch(/initial-value: 0/);
    }
  });

  it('adds the M3 window size classes as breakpoints', () => {
    expect(css).toMatch(/@media \(width >= 600px\)\s*\{\s*\.medium\\:bg-primary/);
  });

  it('drives dark: from data-mode, including system mode', () => {
    expect(css).toMatch(/prefers-color-scheme: dark[^}]*data-mode='dark'/);
    expect(css).toMatch(/prefers-color-scheme: dark[^}]*data-mode='system'/);
  });

  it('ships all built-in themes and the token variables', () => {
    for (const theme of ['baseline', 'ocean', 'forest', 'sunset', 'rose', 'slate']) {
      expect(css).toContain(`[data-theme="${theme}"]`);
    }
    expect(css).toContain('--md-sys-state-hover-state-layer-opacity: 0.08');
    expect(css).toContain('--md-sys-motion-spring-spatial-fast-easing: linear(');
  });

  it('keeps interaction utilities layout-neutral', () => {
    const layoutProperties =
      /\b(position|overflow|transform|translate|z-index|contain|will-change|filter)\s*:/;
    for (const utility of ['.state-layer', '.focus-ring', '.focus-ring-inset']) {
      expect(rule(css, utility)).not.toMatch(layoutProperties);
    }
    expect(rule(css, '.state-layer')).toContain('background-image');
    expect(rule(css, '.focus-ring')).toContain('outline');
  });

  it("resets an overlay box's insets outside the utilities layer, so a consumer inset loses", () => {
    expect(rule(css, '[data-overlay-placement]')).toContain('inset: auto');
    const at = css.indexOf('[data-overlay-placement]');
    // Not inside any block (a `@layer` above all), so it sits outside the layers.
    const open: string[] = [];
    for (const match of css.slice(0, at).matchAll(/@layer[^{;]*\{|\{|\}/g)) {
      if (match[0] === '}') open.pop();
      else open.push(match[0]);
    }
    expect(open).toEqual([]);
  });

  it('registers the animatable state-layer properties', () => {
    expect(css).toContain('@property --m3-state-opacity');
    expect(css).toContain('@property --m3-ripple-radius');
  });
});

describe('generated CSS', () => {
  it('switches spring tokens with data-motion and reduced motion', () => {
    const tokens = generateTokensCss();
    expect(tokens).toContain(':root,\n[data-motion="expressive"]');
    expect(tokens).toContain('[data-motion="standard"]');
    expect(tokens).toMatch(/prefers-reduced-motion: reduce\) \{\n:root,\n\[data-motion\]/);
  });

  it('sets --md-sys-density from data-density, 0 at the root', () => {
    const tokens = generateTokensCss();
    expect(rule(tokens, ':root,\n[data-density="0"]')).toContain('--md-sys-density: 0;');
    for (const level of [-1, -2, -3]) {
      expect(rule(tokens, `[data-density="${level}"]`)).toContain(`--md-sys-density: ${level};`);
    }
  });

  it('makes spatial springs instant under reduced motion, keeping the effects springs', () => {
    const reduced = generateTokensCss().split('@media (prefers-reduced-motion: reduce)')[1]!;
    for (const speed of ['fast', 'default', 'slow']) {
      expect(reduced).toContain(`--md-sys-motion-spring-spatial-${speed}-duration: 0ms;`);
      expect(reduced).toMatch(
        new RegExp(`--md-sys-motion-spring-effects-${speed}-duration: [1-9]\\d*ms;`),
      );
    }
  });

  it('writes the type scale in rem, so text follows the browser font size', () => {
    const tokens = generateTokensCss();
    expect(tokens).toContain('--md-sys-typescale-body-large-size: 1rem;');
    expect(tokens).toContain('--md-sys-typescale-body-large-line-height: 1.5rem;');
    expect(tokens).toContain('--md-sys-typescale-body-large-tracking: 0.03125rem;');
    expect(tokens).toContain('--md-sys-typescale-display-large-size: 3.5625rem;');
    expect(tokens).toContain('--md-sys-typescale-display-large-tracking: -0.0125rem;');
    expect(tokens).not.toMatch(/--md-sys-typescale-[\w-]+-(size|line-height|tracking): [-\d.]+px;/);
  });

  it('declares the elevation shadows on every theme scope, so they take its shadow colour', () => {
    const tokens = generateTokensCss();
    const scoped = rule(tokens, ':root,\n[data-theme] {');
    for (const level of [0, 1, 2, 3, 4, 5]) {
      expect(scoped).toContain(`--md-sys-elevation-level-${level}:`);
    }
    // The same values as before, read from the shadow colour wherever they're declared.
    expect(scoped).toContain(
      '--md-sys-elevation-level-3: 0 1px 3px 0 color-mix(in srgb, var(--md-sys-color-shadow) 30%, transparent), 0 4px 8px 3px color-mix(in srgb, var(--md-sys-color-shadow) 15%, transparent);',
    );
    expect(scoped).toContain('--md-sys-elevation-level-0: none;');
    // Only there: not also in the root-only block.
    expect(tokens.match(/--md-sys-elevation-level-3:/g)).toHaveLength(1);
  });

  it('is deterministic', () => {
    expect(generateTokensCss()).toBe(generateTokensCss());
    expect(generateTailwindThemeCss()).toBe(generateTailwindThemeCss());
  });
});
