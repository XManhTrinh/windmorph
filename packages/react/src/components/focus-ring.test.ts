// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { collectClasses, compiledCss, uncompiledClasses } from '../../test/tailwind-classes';
import { generateSchemeColors } from '../theme/scheme';
import { BUILT_IN_THEMES, CONTRAST_LEVEL_NAMES, type ColorRole } from '../tokens/color';
import { chipStyles } from './chip/chip-styles';
import { filterChipTokenSet } from './chip/chip-tokens';
import { datePickerStyles } from './date-picker/date-picker-styles';
import { datePickerTokenSet } from './date-picker/date-picker-tokens';
import { listStyles } from './list/list-styles';
import { listTokenSet } from './list/list-tokens';
import { menuPageStyles } from './menu/menu-page-styles';
import { menuStyles } from './menu/menu-styles';
import { menuTokenSet } from './menu/menu-tokens';
import { navItemStyles } from './navigation/nav-item-styles';
import { searchBarStyles } from './search/search-styles';
import { searchBarTokenSet } from './search/search-tokens';
import { textFieldStyles } from './text-field/text-field-styles';
import { textFieldTokenSet } from './text-field/text-field-tokens';
import { timePickerStyles } from './time-picker/time-picker-styles';
import { timePickerTokenSet } from './time-picker/time-picker-tokens';
import { dockedToolbarStyles, floatingToolbarStyles } from './toolbar/toolbar-styles';
import { dockedToolbarTokenSet, floatingToolbarTokenSet } from './toolbar/toolbar-tokens';

/*
 * The focus ring is `secondary`, a colour for the page. Inside a coloured item (a selected menu
 * item's `tertiary-container`), or on a coloured container (a vibrant toolbar), it was as low as
 * 1:1, so those set `--_wm-focus-ring-color` to the colour of the content on that ground
 * (2026-12-24; the snackbar, since 0.2.33, has `inverse-primary`). WCAG 1.4.11 asks for 3:1.
 */

function channels(hex: string): number[] {
  return [1, 3, 5].map((index) => Number.parseInt(hex.slice(index, index + 2), 16));
}

function luminance(color: number[]): number {
  const [r = 0, g = 0, b = 0] = color.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: number[], b: number[]): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** Every built-in theme, light and dark, at each contrast level. */
const SCHEMES = Object.entries(BUILT_IN_THEMES).flatMap(([name, seed]) =>
  [false, true].flatMap((isDark) =>
    CONTRAST_LEVEL_NAMES.map((level) => ({
      where: `${name} ${isDark ? 'dark' : 'light'} ${level}`,
      colors: generateSchemeColors(seed, isDark, level),
    })),
  ),
);

/**
 * The schemes where a ring is under 3:1 on its ground: the ground alone, and under the item's
 * focus layer (10% of its content's colour), which an inset ring is drawn over.
 */
function tooFaint(ring: ColorRole, ground: ColorRole, layer: ColorRole): string[] {
  return SCHEMES.flatMap(({ where, colors }) => {
    const base = channels(colors[ground]);
    const top = channels(colors[layer]);
    const focused = base.map((channel, index) => channel * 0.9 + top[index]! * 0.1);
    const lowest = Math.min(
      ...[base, focused].map((color) => contrast(channels(colors[ring]), color)),
    );
    return lowest < 3 ? [`${where}: ${lowest.toFixed(2)}`] : [];
  });
}

const role = (name: ColorRole) => `var(--md-sys-color-${name})`;

interface Place {
  /** The classes of the element that sets the ring's colour. */
  classes: string;
  /** The class that sets it. */
  ringClass: string;
  ring: ColorRole;
  ground: ColorRole;
  /** What the ring and the ground come from: a class of the element, or a token's default. */
  from: (string | [value: unknown, role: ColorRole])[];
}

const standardMenu = menuTokenSet.scopes!.variant!.standard!.tokens!;
const vibrantMenu = menuTokenSet.scopes!.variant!.vibrant!.fixed!;
const chip = chipStyles({ kind: 'filter', split: 'two' });

const PLACES: Record<string, Place> = {
  'a selected menu item, or option of a Select or an Autocomplete': {
    classes: menuStyles({ variant: 'standard' }).item(),
    ringClass: 'data-selected:[--_wm-focus-ring-color:currentColor]',
    ring: 'on-tertiary-container',
    ground: 'tertiary-container',
    from: [
      'data-selected:text-[color:var(--_md-comp-menus-menu-item-selected-label-text-color)]',
      [standardMenu['menu-item-selected-label-text-color']!.value, 'on-tertiary-container'],
      [standardMenu['menu-item-selected-container-color']!.value, 'tertiary-container'],
    ],
  },
  "a vibrant menu's item": {
    classes: menuStyles({ variant: 'vibrant' }).item(),
    ringClass: '[--_wm-focus-ring-color:currentColor]',
    ring: 'on-tertiary-container',
    ground: 'tertiary-container',
    from: [
      'text-[color:var(--_md-comp-menus-menu-item-label-text-color)]',
      [vibrantMenu['menu-item-label-text-color'], 'on-tertiary-container'],
      [vibrantMenu['container-color'], 'tertiary-container'],
    ],
  },
  "a vibrant menu's selected item": {
    classes: menuStyles({ variant: 'vibrant' }).item(),
    ringClass: 'data-selected:[--_wm-focus-ring-color:currentColor]',
    ring: 'on-tertiary',
    ground: 'tertiary',
    from: [
      [vibrantMenu['menu-item-selected-label-text-color'], 'on-tertiary'],
      [vibrantMenu['menu-item-selected-container-color'], 'tertiary'],
    ],
  },
  "the Back button of a vibrant menu's submenu, shown in place": {
    classes: menuStyles({ variant: 'vibrant' }).sheetBack({ class: menuPageStyles().back() }),
    ringClass: '[--_wm-focus-ring-color:currentColor]',
    ring: 'on-tertiary-container',
    ground: 'tertiary-container',
    from: [
      'text-[color:var(--_md-comp-menus-menu-item-leading-icon-color)]',
      [vibrantMenu['menu-item-leading-icon-color'], 'on-tertiary-container'],
      [vibrantMenu['container-color'], 'tertiary-container'],
    ],
  },
  'a selected list item, and the controls in it': {
    classes: listStyles({ interactive: true }).item(),
    ringClass:
      'data-selected:[--_wm-focus-ring-color:var(--_md-comp-list-list-item-selected-label-text-color)]',
    ring: 'on-secondary-container',
    ground: 'secondary-container',
    from: [
      [listTokenSet.tokens['list-item-selected-label-text-color'].value, 'on-secondary-container'],
      [listTokenSet.tokens['list-item-selected-container-color'].value, 'secondary-container'],
    ],
  },
  "a selected chip's remove button": {
    classes: chip.remove(),
    ringClass: 'group-data-selected/chip:[--_wm-focus-ring-color:currentColor]',
    ring: 'on-secondary-container',
    ground: 'secondary-container',
    from: [
      [filterChipTokenSet.tokens['selected-label-text-color'].value, 'on-secondary-container'],
      [filterChipTokenSet.tokens['flat-selected-container-color'].value, 'secondary-container'],
    ],
  },
  'the controls on a vibrant docked toolbar': {
    classes: dockedToolbarStyles({ color: 'vibrant' }).root(),
    ringClass: '[--_wm-focus-ring-color:var(--md-sys-color-on-primary-container)]',
    ring: 'on-primary-container',
    ground: 'primary-container',
    from: [
      'text-on-primary-container',
      [
        dockedToolbarTokenSet.scopes!.color!.vibrant!.tokens!['container-color']!.value,
        'primary-container',
      ],
    ],
  },
  'the controls on a vibrant floating toolbar': {
    classes: floatingToolbarStyles({ color: 'vibrant' }).root(),
    ringClass: '[--_wm-focus-ring-color:var(--md-sys-color-on-primary-container)]',
    ring: 'on-primary-container',
    ground: 'primary-container',
    from: [
      'text-on-primary-container',
      [
        floatingToolbarTokenSet.scopes!.color!.vibrant!.tokens!['container-color']!.value,
        'primary-container',
      ],
    ],
  },
  'the controls on a vibrant floating toolbar beside its FAB': {
    classes: floatingToolbarStyles({ color: 'vibrant', hasFab: true }).surface(),
    ringClass: '[--_wm-focus-ring-color:var(--md-sys-color-on-primary-container)]',
    ring: 'on-primary-container',
    ground: 'primary-container',
    from: [],
  },
  'the picked half of the AM / PM selector': {
    classes: timePickerStyles().periodOption(),
    ringClass: 'data-selected:[--_wm-focus-ring-color:currentColor]',
    ring: 'on-tertiary-container',
    ground: 'tertiary-container',
    from: [
      'data-selected:text-on-tertiary-container',
      [
        timePickerTokenSet.tokens['period-selector-selected-container-color'].value,
        'tertiary-container',
      ],
    ],
  },
  "the clock dial's picked number": {
    classes: timePickerStyles().dialFocus(),
    ringClass: 'data-selected:stroke-on-primary',
    ring: 'on-primary',
    ground: 'primary',
    from: [
      [timePickerTokenSet.tokens['clock-dial-selector-handle-container-color'].value, 'primary'],
    ],
  },
  'a day between the ends of a range': {
    classes: datePickerStyles().cell(),
    ringClass:
      'data-[range=middle]:[--_wm-focus-ring-color:var(--md-sys-color-on-secondary-container)]',
    ring: 'on-secondary-container',
    ground: 'secondary-container',
    from: [
      // Drawn inside the day: outside it, the ring lies on the band and on the panel, which no
      // one colour shows on (at medium and high contrast in light mode, one is dark, one light).
      'data-range:[--md-sys-focus-indicator-offset:calc(var(--md-sys-focus-indicator-thickness)*-1)]',
      [
        datePickerTokenSet.tokens['range-selection-active-indicator-container-color'].value,
        'secondary-container',
      ],
    ],
  },
  ...Object.fromEntries(
    (['start', 'end'] as const).map((end) => [
      `the ${end} of a range`,
      {
        classes: datePickerStyles().cell(),
        ringClass: `data-[range=${end}]:[--_wm-focus-ring-color:var(--_md-comp-date-picker-modal-date-selected-label-text-color)]`,
        ring: 'on-primary',
        ground: 'primary',
        from: [
          [datePickerTokenSet.tokens['date-selected-label-text-color'].value, 'on-primary'],
          [datePickerTokenSet.tokens['date-selected-container-color'].value, 'primary'],
        ],
      } satisfies Place,
    ]),
  ),
};

describe('the focus ring on a coloured ground', () => {
  it.each(Object.entries(PLACES))('%s has its content’s colour, 3:1 or more', (_, place) => {
    const classes = place.classes.split(' ');
    expect(classes).toContain(place.ringClass);
    for (const source of place.from) {
      if (typeof source === 'string') expect(classes).toContain(source);
      else expect(source[0]).toBe(role(source[1]));
    }
    expect(tooFaint(place.ring, place.ground, place.ring)).toEqual([]);
    // The page's colour isn't enough here, or this place wouldn't need its own.
    expect(tooFaint('secondary', place.ground, place.ring)).not.toEqual([]);
  });

  it('stays `secondary` for a vibrant toolbar’s FAB, which sits on the page', () => {
    expect(floatingToolbarStyles({ color: 'vibrant', hasFab: true }).root()).not.toContain(
      '--_wm-focus-ring-color',
    );
  });

  it('stays `secondary` in a search field, whose own surface it lies on wherever the field sits', () => {
    expect(searchBarStyles().field().split(' ')).toContain(
      '[--_wm-focus-ring-color:var(--md-sys-color-secondary)]',
    );
    expect(searchBarTokenSet.tokens['container-color'].value).toBe(role('surface-container-high'));
    // The colour it would take over from a vibrant toolbar doesn't show there.
    expect(tooFaint('on-primary-container', 'surface-container-high', 'on-surface')).not.toEqual(
      [],
    );
  });

  it('stays `secondary` for the buttons in a filled field, and on an elevated chip, which have a surface of their own', () => {
    const reset = '[--_wm-focus-ring-color:var(--md-sys-color-secondary)]';
    const container = (variant: 'filled' | 'outlined') =>
      textFieldStyles({ variant }).container().split(' ');
    const remove = (elevated: boolean) =>
      chipStyles({ kind: 'filter', split: 'two', elevated }).remove().split(' ');
    expect(container('filled')).toContain(reset);
    expect(remove(true)).toContain(reset);
    // Neither an outlined field nor a flat chip has a fill: their buttons lie on what's behind.
    expect(container('outlined')).not.toContain(reset);
    expect(remove(false)).not.toContain(reset);
    // A selected chip's fill still has its label's colour (a variant's class beats a plain one).
    expect(remove(true)).toContain(
      'group-data-selected/chip:[--_wm-focus-ring-color:currentColor]',
    );
    const field = textFieldTokenSet.scopes!.variant!.filled!.tokens!['container-color']!.value;
    const elevated = filterChipTokenSet.tokens['elevated-unselected-container-color'].value;
    expect([field, elevated]).toEqual([
      role('surface-container-highest'),
      role('surface-container-low'),
    ]);
    // A vibrant toolbar's colour doesn't show on either.
    for (const ground of ['surface-container-highest', 'surface-container-low'] as const) {
      expect(tooFaint('on-primary-container', ground, 'on-surface'), ground).not.toEqual([]);
    }
  });

  it('is drawn by a chip that holds its button from the same colour', () => {
    const css = [chip.root(), chipStyles({ kind: 'input', split: 'removeOnly' }).root()]
      .flatMap((classes) => classes.split(' '))
      .filter((name) => /\[outline:/.test(name));
    expect(css).toHaveLength(3);
    for (const name of css) {
      expect(name).toContain(
        'var(--_wm-forced-focus-ring-color,_var(--_wm-focus-ring-color,var(--md-sys-focus-indicator-color,var(--md-sys-color-secondary))))',
      );
    }
  });

  it('compiles, the variable’s own underscore kept', async () => {
    const classes = collectClasses([
      ...Object.values(PLACES).map((place) => place.classes),
      chip.root(),
    ]).filter((name) => name.includes('focus-ring-color') || name.includes('stroke-on-primary'));
    expect(await uncompiledClasses(classes)).toEqual([]);
    const css = await compiledCss(classes);
    expect(css).not.toMatch(/-- wm-focus|--\s+wm/);
    expect(css).toMatch(
      /outline: var\(--md-sys-focus-indicator-thickness\) solid var\(--_wm-forced-focus-ring-color,\s*var\(--_wm-focus-ring-color/,
    );
  });
});

describe('the focus ring on an app’s own surface', () => {
  it('takes `--md-sys-focus-indicator-color`, after a component’s own colour and before `secondary`', async () => {
    const css = (await compiledCss(['focus-ring', 'focus-ring-inset'])).replace(/\s+/g, '');
    const color =
      'var(--_wm-forced-focus-ring-color,var(--_wm-focus-ring-color,var(--md-sys-focus-indicator-color,var(--md-sys-color-secondary))))';
    expect(css.split(`outline:var(--md-sys-focus-indicator-thickness)solid${color}`)).toHaveLength(
      3,
    );
  });

  it('takes it on a navigation item’s pill too, which draws its own outline', () => {
    expect(navItemStyles().pill().split(' ')).toContain(
      'outline-[color:var(--_wm-forced-focus-ring-color,var(--md-sys-focus-indicator-color,var(--md-sys-color-secondary)))]',
    );
  });
});

describe('the focus ring in forced colours', () => {
  it('is `CanvasText`, whatever colour a component or an app gives it', async () => {
    const css = (await compiledCss(['focus-ring'])).replace(/\s+/g, '');
    expect(css).toContain(
      '@media(forced-colors:active){:root{--_wm-forced-focus-ring-color:CanvasText;}}',
    );
  });

  it('is `HighlightText` where it lies inside a `Highlight` fill', async () => {
    const places = {
      'the ends of a date range': [
        datePickerStyles().cell(),
        ['start', 'end'].map((end) => `forced-colors:data-[range=${end}]:`),
      ],
      'the picked half of a period selector': [
        timePickerStyles().periodOption(),
        ['forced-colors:data-selected:'],
      ],
    } as const;
    for (const [place, [classes, states]] of Object.entries(places)) {
      for (const state of states) {
        const name = `${state}[--_wm-forced-focus-ring-color:HighlightText]`;
        expect(classes.split(' '), place).toContain(name);
        expect(await uncompiledClasses([name])).toEqual([]);
      }
    }
  });
});

describe('the focus ring on the page', () => {
  it('is `secondary`, 3:1 or more on every surface', () => {
    const surfaces: ColorRole[] = [
      'surface',
      'surface-dim',
      'surface-bright',
      'surface-variant',
      'surface-container-lowest',
      'surface-container-low',
      'surface-container',
      'surface-container-high',
      'surface-container-highest',
    ];
    for (const surface of surfaces) {
      expect(tooFaint('secondary', surface, 'on-surface'), surface).toEqual([]);
    }
  });
});
