// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  collectClasses,
  nonLiteralClasses,
  uncompiledClasses,
} from '../../../test/tailwind-classes';
import { snackbarHostStyles, snackbarStyles } from './snackbar-styles';

function* outputs() {
  for (const newLine of [false, true])
    for (const dismissible of [false, true]) {
      const slots = snackbarStyles({ newLine, dismissible });
      for (const slot of Object.values(slots)) yield slot();
    }
  for (const slot of Object.values(snackbarHostStyles())) yield slot();
}

describe('snackbar styles', () => {
  const classes = collectClasses(outputs());

  it('writes every class literally so Tailwind can find it', async () => {
    expect(
      await nonLiteralClasses(new URL('./snackbar-styles.ts', import.meta.url), classes),
    ).toEqual([]);
  });

  it('only uses classes that Tailwind and the M3 stylesheet generate', async () => {
    expect(await uncompiledClasses(classes)).toEqual([]);
  });
});

describe('snackbar focus ring', () => {
  it('is inverse-primary on the action and the dismiss button, not the page colour', () => {
    const slots = snackbarStyles();
    for (const slot of [slots.action(), slots.dismiss()]) {
      expect(slot.split(' ')).toContain(
        '[--_wm-focus-ring-color:var(--md-sys-color-inverse-primary)]',
      );
    }
  });

  it("is drawn by the focus-ring utilities from that colour, `secondary` when it isn't set", () => {
    const css = readFileSync(new URL('../../styles/utilities.css', import.meta.url), 'utf8');
    const rings = css.match(/outline: [^;]*focus-indicator-thickness\)\s+solid\s+[^;]*;/gu) ?? [];
    expect(rings).toHaveLength(2);
    for (const ring of rings) {
      expect(ring.replace(/\s+/gu, '')).toContain(
        'var(--_wm-focus-ring-color,var(--md-sys-focus-indicator-color,var(--md-sys-color-secondary)))',
      );
    }
  });
});

describe('snackbar host styles', () => {
  const host = snackbarHostStyles();
  const classes = (value: string) => value.split(' ');

  it('lets presses through the host and its rows, and only the snackbars take them', () => {
    expect(classes(host.root())).toContain('pointer-events-none');
    expect(classes(host.item())).toContain('*:pointer-events-auto');
    expect(classes(host.item())).not.toContain('pointer-events-none');
  });

  it("puts the host on the snackbar layer, which an app's z-index replaces", () => {
    expect(classes(host.root())).toContain('z-(--md-sys-z-snackbar)');
    const overridden = classes(host.root({ class: 'z-40' }));
    expect(overridden).toContain('z-40');
    expect(overridden).not.toContain('z-(--md-sys-z-snackbar)');
  });
});
