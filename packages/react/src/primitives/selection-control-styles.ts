import { tv } from '../utils/tv';

/**
 * Where a control sits beside its label: `start` (before it, the default) or `end` (after it,
 * as a settings row's switch). Logical sides, so right to left mirrors it.
 */
export type ControlPlacement = 'start' | 'end';

/**
 * Shared anatomy of checkboxes, radio buttons and switches: a root `<label>`, the
 * control (focus ring, touch target; for `kind: 'circle'` also the 40px round state
 * layer, which web density shrinks) and the label text. State layers
 * follow the M3 spec: on-surface when unselected, primary when selected, inverted while
 * pressed, error when invalid. Recipes `extend` this and style their own indicator with
 * `group-data-*\/control:` variants. Every class is written out in full.
 */
export const selectionControlStyles = tv({
  slots: {
    root: [
      'group/control inline-flex cursor-pointer items-center align-middle select-none',
      'text-body-large text-on-surface',
      'data-disabled:cursor-default data-disabled:text-on-surface/38',
    ],
    // Library-owned inner wrapper holding the indicator, focus ring and touch target.
    control: 'relative inline-flex shrink-0 items-center justify-center focus-ring',
    // The label's spacing is on its far side from the control, mirrored with the placement.
    label: 'min-w-0',
  },
  variants: {
    kind: {
      // Checkboxes and radio buttons: the control is the 40px state-layer circle, 4px less per
      // density step (40 → 36 → 32 → 28px, Material Components Web's checkbox and radio
      // density); the ripple keeps its proportions (half the size, from 30%).
      circle: {
        control: [
          'size-[calc(40px+var(--md-sys-density,0)*4px)] rounded-full state-layer',
          '[--m3-ripple-size:calc(20px+var(--md-sys-density,0)*2px)] [--m3-ripple-start:calc(12px+var(--md-sys-density,0)*1.2px)]',
          '[--m3-state-layer-color:var(--md-sys-color-on-surface)]',
          'data-checked:[--m3-state-layer-color:var(--md-sys-color-primary)] data-indeterminate:[--m3-state-layer-color:var(--md-sys-color-primary)]',
          'data-pressed:[--m3-state-layer-color:var(--md-sys-color-primary)]',
          'data-checked:data-pressed:[--m3-state-layer-color:var(--md-sys-color-on-surface)] data-indeterminate:data-pressed:[--m3-state-layer-color:var(--md-sys-color-on-surface)]',
          // Invalid wins in every state (stacked, so it never depends on CSS order): the
          // state layer is `error` selected or not, pressed or not (md.comp.checkbox.error.*).
          'data-invalid:[--m3-state-layer-color:var(--md-sys-color-error)]',
          'data-invalid:data-checked:[--m3-state-layer-color:var(--md-sys-color-error)] data-invalid:data-indeterminate:[--m3-state-layer-color:var(--md-sys-color-error)]',
          'data-invalid:data-pressed:[--m3-state-layer-color:var(--md-sys-color-error)]',
          'data-invalid:data-checked:data-pressed:[--m3-state-layer-color:var(--md-sys-color-error)] data-invalid:data-indeterminate:data-pressed:[--m3-state-layer-color:var(--md-sys-color-error)]',
        ],
      },
      // Switches: the control is the track; the recipe adds a state layer that follows the thumb.
      track: { control: 'rounded-full' },
    },
    // `end`: the label comes first and grows, so a full-width row puts the control at its end
    // (2026-11-15, a settings row's switch).
    controlPlacement: {
      start: {},
      end: { label: 'flex-1' },
    },
  },
  compoundVariants: [
    // The focus ring is 3px at a 2px offset, so it ends 5px past the 40px control: the 8px on the
    // control's side keeps it off the label's first letter.
    { kind: 'circle', class: { label: 'ps-[8px] pe-[8px]' } },
    { kind: 'track', controlPlacement: 'start', class: { label: 'ps-[12px] pe-[8px]' } },
    { kind: 'track', controlPlacement: 'end', class: { label: 'ps-[8px] pe-[12px]' } },
  ],
  defaultVariants: { kind: 'circle', controlPlacement: 'start' },
});
