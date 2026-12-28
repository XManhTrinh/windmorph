import { tv, type VariantProps } from '../../utils/tv';

/*
 * Values follow the M3 chips spec (m3.material.io, Specs and Accessibility tabs), with
 * Compose Material 3's chip token files for what the spec leaves out (2026-10-13):
 *
 * - At least 32px tall (a minimum, so a chip grows around text at a large browser font
 *   size, as Compose's `defaultMinSize` does; `h-fit` keeps a stretching parent from making
 *   it taller; 2026-10-13), 8px corners for every chip, `label-large`, 18px icons, 24px avatars with
 *   12px corners, a 1px `outline-variant` border when flat (`outline` with the strong
 *   outline). Elevated chips are `surface-container-low` at level 1 (hover 2, dragged 4).
 * - Padding: 16px at an edge without an icon, 8px beside an icon (4px beside an avatar),
 *   and 8px between elements. Input chips without a leading element keep Compose's 12px.
 *   Padding counts from the container's edge, as Compose's border overlays the content:
 *   a flat chip's 1px border is taken out of its edge padding (`--m3-chip-border`).
 * - Elevation never shows a press: hover raises a chip (elevated 1 → 2, a flat selected
 *   filter chip 0 → 1) only while it isn't pressed, keyboard-focused or dragged.
 * - A keyboard-focused flat chip's border is `on-surface` (assist, suggestion) or
 *   `on-surface-variant` (unselected filter and input chips).
 * - Leading icons are `primary`; a selected filter chip's is `on-secondary-container`, a
 *   selected input chip's `primary`, an unselected input chip's `on-surface-variant`.
 * - The remove button has a 48px target, and a chip with one is at least 88px wide. Where the
 *   chip's main part takes presses too (a filter chip's toggle, an input chip's action), the
 *   target is 41px wide: M3's 8px between the label and the icon leaves no room for 48px
 *   without covering the label, and a press on the label belongs to the main part.
 * - Web density (`--md-sys-density`): each step takes 4px off the minimum height, 32 → 28 →
 *   24px, and -3 stays at 24px (Material Components Web's chip density: 32px, 24px at its
 *   densest, -2). `--m3-chip-height` holds it; the avatar and the remove button's state layer
 *   are at most the height inside the border (24px, 22px in a flat 24px chip), so they never
 *   make a dense chip taller. The 48px touch target stays (M3: "a minimum 48dp target size,
 *   regardless of placement or density"), extending beyond the chip.
 * - Disabled: content `on-surface` 38%, borders `on-surface` 12%, containers `on-surface`
 *   12% at level 0.
 *
 * The resting corners, label and leading-icon colours, flat borders, elevated containers and
 * the flat selected containers and labels come from the component tokens (`chip-tokens.ts`,
 * `--md-comp-<kind>-chip-*`). Each kind is its own M3 token set, so each kind's classes read
 * its own private variables. A consumer class (`bg-tertiary`, `rounded-corner-medium`)
 * still wins in `cn()`.
 *
 * Every class is written out in full so Tailwind can find it.
 */

/** Transitions: padding on fast spatial, colours and elevation on fast effects. */
const motion = [
  '[--m3-transition-property:padding-inline-start,background-color,color,box-shadow,border-color]',
  '[--m3-transition-duration:var(--md-sys-motion-spring-spatial-fast-duration),var(--md-sys-motion-spring-effects-fast-duration),var(--md-sys-motion-spring-effects-fast-duration),var(--md-sys-motion-spring-effects-fast-duration),var(--md-sys-motion-spring-effects-fast-duration)]',
  '[--m3-transition-easing:var(--md-sys-motion-spring-spatial-fast-easing),var(--md-sys-motion-spring-effects-fast-easing),var(--md-sys-motion-spring-effects-fast-easing),var(--md-sys-motion-spring-effects-fast-easing),var(--md-sys-motion-spring-effects-fast-easing)]',
  '[--m3-transition-delay:0s,0s,0s,0s,0s]',
];

/**
 * A container of buttons shows the state layer of whichever one is interacted with, and keeps
 * a pressed layer while a menu opened from its main button is open, as a chip that is one
 * button does (`data-menu-open`).
 */
const containerStateLayers = [
  'has-data-hovered:[--m3-state-opacity:var(--md-sys-state-hover-state-layer-opacity)]',
  'has-data-focus-visible:[--m3-state-opacity:var(--md-sys-state-focus-state-layer-opacity)]',
  'has-data-pressed:[--m3-state-opacity:var(--md-sys-state-pressed-state-layer-opacity)]',
  'has-data-menu-open:[--m3-open-opacity:var(--md-sys-state-pressed-state-layer-opacity)]',
];

/** With a remove button the chip is at least 88px wide (M3), and only its buttons are pressed. */
const containerStates = ['min-w-[88px] cursor-default', ...containerStateLayers];

/** Variant definitions for the chips; extend them to add variants. */
export const chipStyles = tv({
  slots: {
    root: [
      'group/chip inline-flex h-fit min-h-[var(--m3-chip-height)] max-w-full shrink-0 cursor-pointer items-center align-middle',
      '[--m3-chip-height:max(24px,calc(32px+var(--md-sys-density,0)*4px))]',
      // An avatar's or the remove button's size: 24px, or the height inside a dense chip's border.
      '[--m3-chip-slot:min(24px,calc(var(--m3-chip-height)-2*var(--m3-chip-border)))]',
      'font-plain text-label-large whitespace-nowrap select-none',
      'state-layer focus-ring',
      // A chip that holds its main button (a toggle or an action beside a remove button, an
      // input chip's action) draws that button's focus indicator itself, round the whole
      // chip: on the button inside, a consumer `overflow-hidden` on the chip clipped it. As the
      // `focus-ring` utility's, its colour follows the ground the chip is on.
      'has-[[data-chip-primary][data-focus-visible]]:[outline:var(--md-sys-focus-indicator-thickness)_solid_var(--_wm-forced-focus-ring-color,_var(--_wm-focus-ring-color,var(--md-sys-focus-indicator-color,var(--md-sys-color-secondary))))]',
      'has-[[data-chip-primary][data-focus-visible]]:[outline-offset:var(--md-sys-focus-indicator-offset)]',
      ...motion,
      'data-disabled:cursor-default data-disabled:text-on-surface/38',
    ],
    // Library-owned inner wrapper: holds the touch target.
    content: 'relative inline-flex min-w-0 items-center',
    // Icons: disabled beats their own colours through the named group's specificity.
    leading:
      'inline-flex shrink-0 items-center justify-center [&>svg]:size-[18px] [&>:only-child:has(>svg)]:size-[18px] group-data-disabled/chip:text-on-surface/38',
    label: 'min-w-0 truncate',
    trailing:
      'inline-flex size-[18px] shrink-0 items-center justify-center [&>svg]:size-full [&>:only-child:has(>svg)]:size-full group-data-disabled/chip:text-on-surface/38',
    // Filter chips: the built-in check grows in when selected.
    check: [
      'grid grid-cols-[0fr] opacity-0 in-data-selected:grid-cols-[1fr] in-data-selected:opacity-100',
      '[transition-property:grid-template-columns,opacity]',
      '[transition-duration:var(--md-sys-motion-spring-spatial-fast-duration),var(--md-sys-motion-spring-effects-fast-duration)]',
      '[transition-timing-function:var(--md-sys-motion-spring-spatial-fast-easing),var(--md-sys-motion-spring-effects-fast-easing)]',
    ],
    checkInner: 'flex min-w-0 overflow-hidden',
    checkIcon:
      'inline-flex size-[18px] shrink-0 me-[8px] [&>svg]:size-full [&>:only-child:has(>svg)]:size-full',
    avatar:
      'size-[var(--m3-chip-slot)] shrink-0 overflow-hidden rounded-corner-medium [&>img]:size-full [&>img]:object-cover group-data-disabled/chip:opacity-38',
    // The remove button: an 18px icon in a 24px round state layer (less in a dense flat chip),
    // with a 48px target. Its margins put the icon 8px from the label and from the chip's end.
    remove: [
      'relative ms-[calc(8px-(var(--m3-chip-slot)-18px)/2)] -me-[calc((var(--m3-chip-slot)-18px)/2)] inline-flex size-[var(--m3-chip-slot)] shrink-0 cursor-pointer items-center justify-center rounded-full',
      'state-layer [&>svg]:size-[18px]',
      'data-disabled:cursor-default',
    ],
    // The remove button's touch target: the 48px `TouchTarget`, narrower in a two-part chip.
    removeTarget: '',
    // A two-part chip's main part (its action, selection or label) fills the chip. Its focus
    // indicator is the chip's (see `root`).
    primary:
      'inline-flex min-w-0 flex-1 cursor-pointer items-center self-stretch rounded-[inherit] outline-none data-disabled:cursor-default',
  },
  variants: {
    kind: {
      assist: {
        root: [
          'rounded-[var(--_md-comp-assist-chip-container-shape)]',
          'text-[color:var(--_md-comp-assist-chip-label-text-color)]',
        ],
        leading: 'text-[color:var(--_md-comp-assist-chip-with-icon-icon-color)]',
      },
      suggestion: {
        root: [
          'rounded-[var(--_md-comp-suggestion-chip-container-shape)]',
          'text-[color:var(--_md-comp-suggestion-chip-label-text-color)]',
        ],
        leading:
          'text-[color:var(--_md-comp-suggestion-chip-with-leading-icon-leading-icon-color)]',
      },
      filter: {
        root: [
          'rounded-[var(--_md-comp-filter-chip-container-shape)]',
          'text-[color:var(--_md-comp-filter-chip-unselected-label-text-color)]',
          'data-selected:text-[color:var(--_md-comp-filter-chip-selected-label-text-color)]',
          'data-selected:data-disabled:bg-on-surface/12 data-selected:data-disabled:text-on-surface/38',
        ],
        leading: [
          'text-[color:var(--_md-comp-filter-chip-with-leading-icon-unselected-leading-icon-color)]',
          'group-data-selected/chip:text-on-secondary-container',
          'group-data-disabled/chip:group-data-selected/chip:text-on-surface/38',
        ],
      },
      input: {
        root: [
          'cursor-default rounded-[var(--_md-comp-input-chip-container-shape)]',
          'text-[color:var(--_md-comp-input-chip-unselected-label-text-color)]',
          'data-selected:bg-[var(--_md-comp-input-chip-selected-container-color)]',
          'data-selected:text-[color:var(--_md-comp-input-chip-selected-label-text-color)]',
          'data-selected:data-disabled:bg-on-surface/12 data-selected:data-disabled:text-on-surface/38',
        ],
        leading:
          'group-data-selected/chip:text-primary group-data-disabled/chip:group-data-selected/chip:text-on-surface/38',
      },
    },
    /**
     * How the chip is built: one button, or a static input chip (`none`); a container
     * holding one button, an input chip's action (`action`); a container of two buttons, its
     * main part and the remove button (`two`); or a remove-only input chip, whose one focus
     * stop is the remove button, so its focus ring circles the whole chip (`removeOnly`).
     */
    split: {
      none: {},
      // The container never gets the button's `data-*` states: it reads them from it.
      action: { root: containerStateLayers },
      two: {
        root: containerStates,
        // Drawn inside the button, round its icon: outside it, the indicator reached past
        // the chip's edge, where a consumer `overflow-hidden` on the chip cut it off.
        // On a selected chip's fill it takes the label's colour (3:1 or more, WCAG 1.4.11).
        remove: [
          'focus-ring-inset',
          'group-data-selected/chip:[--_wm-focus-ring-color:currentColor]',
        ],
        // Both parts take presses, so the remove target stops where the label ends instead of
        // reaching 7px over it, where it took the label's presses (2026-11-13): it runs from
        // there, 8px before the icon, to 7px past the chip's end, 41px wide and 48px tall.
        // `inset-x-auto`, `w-auto` and `translate-x-0` take out the primitive's centred 48px
        // box (`left-1/2`, its width and its shift), which the logical insets replace.
        removeTarget:
          'inset-x-auto start-[calc((var(--m3-chip-slot)-18px)/2-8px)] end-[calc((var(--m3-chip-slot)-48px)/2)] w-auto translate-x-0',
      },
      removeOnly: {
        root: [
          ...containerStates,
          'has-data-focus-visible:[outline:var(--md-sys-focus-indicator-thickness)_solid_var(--_wm-forced-focus-ring-color,_var(--_wm-focus-ring-color,var(--md-sys-focus-indicator-color,var(--md-sys-color-secondary))))]',
          'has-data-focus-visible:[outline-offset:var(--md-sys-focus-indicator-offset)]',
        ],
        remove: 'outline-none',
        primary: 'cursor-default',
      },
    },
    elevated: {
      true: {
        root: [
          '[--m3-chip-border:0px] shadow-elevation-1',
          'data-hovered:not-data-pressed:not-data-focus-visible:not-data-dragged:shadow-elevation-2',
          'data-dragged:shadow-elevation-4 data-disabled:bg-on-surface/12 data-disabled:shadow-elevation-0',
          // Forced colours drop the shadow and the container, so the chip takes a 1px border
          // (counted out of its padding, as a flat chip's).
          'forced-colors:[--m3-chip-border:1px] forced-colors:border forced-colors:border-solid forced-colors:border-[CanvasText]',
        ],
      },
      false: {
        root: '[--m3-chip-border:1px] border border-solid bg-transparent data-dragged:shadow-elevation-4 data-disabled:border-on-surface/12',
      },
    },
    /** `strong` draws the border in `outline` for 3:1 contrast (M3's accessibility guidance). */
    outline: {
      standard: {},
      strong: {},
    },
    leading: { none: {}, icon: {}, avatar: {} },
    trailing: { true: {}, false: {} },
  },
  compoundVariants: [
    // The flat border and the elevated container: each kind's own tokens.
    {
      kind: 'assist',
      elevated: false,
      outline: 'standard',
      class: { root: 'border-[color:var(--_md-comp-assist-chip-flat-outline-color)]' },
    },
    {
      kind: 'suggestion',
      elevated: false,
      outline: 'standard',
      class: { root: 'border-[color:var(--_md-comp-suggestion-chip-flat-outline-color)]' },
    },
    {
      kind: 'filter',
      elevated: false,
      outline: 'standard',
      class: { root: 'border-[color:var(--_md-comp-filter-chip-flat-unselected-outline-color)]' },
    },
    {
      kind: 'input',
      elevated: false,
      outline: 'standard',
      class: { root: 'border-[color:var(--_md-comp-input-chip-unselected-outline-color)]' },
    },
    { elevated: false, outline: 'strong', class: { root: 'border-outline' } },
    {
      kind: 'assist',
      elevated: true,
      class: { root: 'bg-[var(--_md-comp-assist-chip-elevated-container-color)]' },
    },
    {
      kind: 'suggestion',
      elevated: true,
      class: { root: 'bg-[var(--_md-comp-suggestion-chip-elevated-container-color)]' },
    },
    // Selected filter and input chips drop their border (Compose: 0dp, transparent).
    {
      kind: ['filter', 'input'],
      elevated: false,
      class: { root: 'data-selected:border-transparent' },
    },
    // Forced colours drop the selected container, so a selected chip shows a 2px `Highlight`
    // border instead (counted out of its padding).
    {
      kind: ['filter', 'input'],
      class: {
        root: 'forced-colors:data-selected:[--m3-chip-border:2px] forced-colors:data-selected:border-2 forced-colors:data-selected:border-solid forced-colors:data-selected:border-[Highlight]!',
      },
    },
    {
      kind: 'filter',
      elevated: false,
      class: {
        root: 'data-selected:bg-[var(--_md-comp-filter-chip-flat-selected-container-color)]',
      },
    },
    {
      kind: 'filter',
      elevated: true,
      class: {
        root: [
          'bg-[var(--_md-comp-filter-chip-elevated-unselected-container-color)]',
          'data-selected:bg-secondary-container',
        ],
      },
    },
    // A flat selected filter chip rises to level 1 on hover only (focus and press stay at 0).
    {
      kind: 'filter',
      elevated: false,
      class: {
        root: 'data-selected:data-hovered:not-data-pressed:not-data-focus-visible:not-data-dragged:shadow-elevation-1',
      },
    },
    // A two-part chip's container is a plain element that never gets `data-hovered`; it rises
    // while either of its buttons is hovered, and not while one is pressed or keyboard-focused.
    // Its remove button's ring lies on the chip's own surface, whatever the chip is on.
    {
      split: 'two',
      elevated: true,
      class: {
        remove: '[--_wm-focus-ring-color:var(--md-sys-color-secondary)]',
        root: 'has-data-hovered:not-has-data-pressed:not-has-data-focus-visible:not-data-dragged:shadow-elevation-2',
      },
    },
    {
      kind: 'filter',
      split: 'two',
      elevated: false,
      class: {
        root: 'data-selected:has-data-hovered:not-has-data-pressed:not-has-data-focus-visible:not-data-dragged:shadow-elevation-1',
      },
    },
    // A keyboard-focused flat chip's border darkens (Compose's Flat*FocusOutlineColor).
    {
      kind: ['assist', 'suggestion'],
      elevated: false,
      class: { root: 'data-focus-visible:border-on-surface' },
    },
    {
      kind: ['filter', 'input'],
      split: 'none',
      elevated: false,
      class: { root: 'data-focus-visible:not-data-selected:border-on-surface-variant' },
    },
    {
      kind: ['filter', 'input'],
      split: ['action', 'two', 'removeOnly'],
      elevated: false,
      class: { root: 'has-data-focus-visible:not-data-selected:border-on-surface-variant' },
    },

    // One-part chips: 16px at an edge without an icon, 8px beside one, 8px between, each
    // edge padding less the flat chip's border.
    // A filter chip without a leading icon grows a check when selected (8 · check · 8).
    {
      kind: ['assist', 'suggestion', 'filter'],
      split: 'none',
      leading: 'none',
      class: { root: 'ps-[calc(16px-var(--m3-chip-border))]' },
    },
    {
      kind: 'filter',
      split: 'none',
      leading: 'none',
      class: { root: 'data-selected:ps-[calc(8px-var(--m3-chip-border))]' },
    },
    {
      kind: ['assist', 'suggestion', 'filter'],
      split: 'none',
      leading: 'icon',
      class: { root: 'ps-[calc(8px-var(--m3-chip-border))]' },
    },
    {
      kind: ['assist', 'suggestion', 'filter'],
      split: 'none',
      trailing: false,
      class: { root: 'pe-[calc(16px-var(--m3-chip-border))]' },
    },
    {
      kind: ['assist', 'suggestion', 'filter'],
      split: 'none',
      trailing: true,
      class: { root: 'pe-[calc(8px-var(--m3-chip-border))]' },
    },
    { kind: ['assist', 'suggestion', 'filter'], leading: 'icon', class: { leading: 'me-[8px]' } },
    { kind: ['assist', 'suggestion', 'filter'], trailing: true, class: { trailing: 'ms-[8px]' } },
    // A filter chip with a remove button: its toggle holds the start padding.
    {
      kind: 'filter',
      split: 'two',
      leading: 'none',
      class: {
        primary:
          'ps-[calc(16px-var(--m3-chip-border))] data-selected:ps-[calc(8px-var(--m3-chip-border))]',
        root: 'pe-[calc(8px-var(--m3-chip-border))]',
      },
    },
    {
      kind: 'filter',
      split: 'two',
      leading: 'icon',
      class: {
        primary: 'ps-[calc(8px-var(--m3-chip-border))]',
        root: 'pe-[calc(8px-var(--m3-chip-border))]',
      },
    },

    // Input: 12px without a leading element, 8px beside an icon, 4px beside an avatar;
    // 8px between elements and at the end beside the remove button, 12px without one.
    { kind: 'input', leading: 'none', class: { primary: 'ps-[calc(12px-var(--m3-chip-border))]' } },
    {
      kind: 'input',
      leading: 'icon',
      class: { primary: 'ps-[calc(8px-var(--m3-chip-border))]', leading: 'me-[8px]' },
    },
    {
      kind: 'input',
      leading: 'avatar',
      class: { primary: 'ps-[calc(4px-var(--m3-chip-border))]', leading: 'me-[8px]' },
    },
    { kind: 'input', trailing: false, class: { primary: 'pe-[calc(12px-var(--m3-chip-border))]' } },
    { kind: 'input', trailing: true, class: { root: 'pe-[calc(8px-var(--m3-chip-border))]' } },
  ],
  defaultVariants: {
    kind: 'assist',
    split: 'none',
    elevated: false,
    outline: 'standard',
    leading: 'none',
    trailing: false,
  },
});

/**
 * Variant definitions for {@link ChipSet}. Chips in a row are 8px apart (M3: "Keep an 8dp
 * minimum space between chips"). Rows are 48px apart, top to top: the space between them is
 * what a chip's 48px touch target adds to its height (16px at density 0; 20 and 24px as web
 * density takes the chips to 28 and 24px), so every chip keeps a 48px target of its own (M3:
 * "a minimum 48dp target size, regardless of placement or density"), as Compose's chips, which
 * take 48dp in a layout, and the Android views' (2026-11-12). At 8px between rows the targets
 * of two rows shared that space and the row below took all of it, so a chip with another
 * under it took presses over 40px.
 */
export const chipSetStyles = tv({
  slots: {
    root: 'flex max-w-full gap-x-[8px] gap-y-[calc(48px-max(24px,calc(32px+var(--md-sys-density,0)*4px)))]',
  },
  variants: {
    layout: {
      // Rows wrap, 48px apart top to top.
      wrap: { root: 'flex-wrap' },
      // One row that scrolls sideways. The padding keeps the chips' 48px targets and focus
      // rings inside the scroll area (more above and below as density makes chips shorter):
      // at each end, the whole ring, its thickness and offset (5px; 4px cut 1px off the first
      // and last chips' rings, 2026-11-15), also as scroll padding, so a chip focus scrolls in
      // keeps its ring in view. The scrollbar stays, thin and in `outline` (2026-10-17):
      // hidden, nothing showed a mouse user that more chips lay beyond the edge, or gave them a
      // way to reach them.
      scroll: {
        root: [
          'flex-nowrap overflow-x-auto overscroll-x-contain pt-[calc(8px-max(-4px,var(--md-sys-density,0)*2px))] pb-[calc(8px-max(-4px,var(--md-sys-density,0)*2px))]',
          'ps-[calc(var(--md-sys-focus-indicator-thickness)+var(--md-sys-focus-indicator-offset))] pe-[calc(var(--md-sys-focus-indicator-thickness)+var(--md-sys-focus-indicator-offset))]',
          'scroll-px-[calc(var(--md-sys-focus-indicator-thickness)+var(--md-sys-focus-indicator-offset))]',
          '[scrollbar-width:thin] [scrollbar-color:var(--md-sys-color-outline)_transparent]',
        ],
      },
    },
  },
  defaultVariants: { layout: 'wrap' },
});

/**
 * The variants of {@link chipStyles}, for building on its styles. They are the recipe's keys, not
 * component props: their names (`hasIcon`, `isOpen`…) follow the classes and may change.
 */
export type ChipStyleProps = VariantProps<typeof chipStyles>;
export type ChipOutline = NonNullable<ChipStyleProps['outline']>;
export type ChipSetLayout = NonNullable<VariantProps<typeof chipSetStyles>['layout']>;
