import { tv } from '../../utils/tv';

/**
 * Variant definitions for `ButtonGroup`, from the M3 Expressive button group specs
 * (2026-10-13). Standard groups space their buttons 18 / 12 / 8 / 8 / 8px apart (XS–XL), so
 * the XS and S buttons' 48px targets don't overlap. Connected groups are 2px apart at every
 * size, and span their container with the buttons sharing the extra width ("The connected
 * button group should span the width of the page or surface it's placed on"); a consumer
 * `w-fit` (or a `max-w-*`) narrows it. Connected buttons are equally wide (2026-10-13, as
 * Compose's connected sample gives each `weight(1f)`): the group is a grid of `1fr` columns
 * (2026-10-15), so a definite width is shared equally, and a group sized by its content gives
 * every button the widest one's natural width, never squeezing a longer label into its
 * padding. The columns are `minmax(auto, 1fr)`, so with too little room a button shrinks no
 * further than its own minimum width, as in a flex row. `auto-cols-auto` on the group sizes
 * them by their content instead. While the press
 * bump pins the buttons' widths (`data-pinned`), the group lays them out as a flex row of the
 * same widths, so the bump can animate their `flex-basis`.
 *
 * With `overflow`, a standard group fills its container's width too, so it can measure the
 * room it has; its buttons stay at the start. Buttons folded into the overflow menu carry
 * `data-overflow-hidden`; while measuring, the group is a flex row of its content's width
 * and no button grows.
 */
export const buttonGroupStyles = tv({
  base: 'items-center',
  variants: {
    variant: {
      standard: 'inline-flex',
      // `content-center`: in a group stretched taller than its buttons, the row stays as tall as
      // they are (they fill it), in the middle. A button with an app's full height (`h-full`,
      // `size-full`, `min-h-full`, behind a variant too; not `max-h-full`) asks for the group's,
      // so the row fills it, as it did before the buttons filled the row (2026-12-24). Read with
      // `content-center` itself, which an app's own `content-*` takes off.
      connected: [
        'grid grid-flow-col auto-cols-[1fr] content-center gap-[2px] data-pinned:flex',
        '[&.content-center:has(>[class*=h-full]:not([class*=x-h-full]),>[class*=size-full])]:content-stretch',
      ],
    },
    size: { xs: '', sm: '', md: '', lg: '', xl: '' },
    fullWidth: { true: '', false: '' },
    overflow: {
      true: 'w-full min-w-0 *:data-overflow-hidden:hidden data-measuring:flex data-measuring:w-max data-measuring:*:grow-0',
      false: '',
    },
  },
  compoundVariants: [
    { variant: 'connected', fullWidth: true, class: 'w-full' },
    { variant: 'connected', fullWidth: false, overflow: false, class: 'inline-grid w-fit' },
    { variant: 'standard', overflow: true, class: 'flex' },
    // XS and S: the spec's 18 / 12px, growing as density shrinks the icon buttons (their
    // default widths: XS max(24px, 32px + 4px a step), S 40px + 4px a step), so neighbouring
    // centres stay 48px apart and their 48px touch targets never overlap (2026-10-15). A
    // group holding a narrow icon button spaces by the narrow width instead (XS max(24px,
    // 28px + 4px a step), S max(28px, 32px + 4px a step), M 48px + 4px a step), so the gap is
    // max(spec, 48px − narrow width) (2026-10-17). The gap is a variable, so a consumer `gap-*`
    // still replaces it.
    {
      variant: 'standard',
      size: 'xs',
      class: [
        'gap-(--m3-button-group-gap)',
        '[--m3-button-group-gap:max(18px,calc(48px-max(24px,calc(32px+var(--md-sys-density,0)*4px))))]',
        'has-[[data-tokens~=md-comp-icon-button][data-width=narrow]]:[--m3-button-group-gap:max(18px,calc(48px-max(24px,calc(28px+var(--md-sys-density,0)*4px))))]',
      ],
    },
    {
      variant: 'standard',
      size: 'sm',
      class: [
        'gap-(--m3-button-group-gap)',
        '[--m3-button-group-gap:max(12px,calc(8px-var(--md-sys-density,0)*4px))]',
        'has-[[data-tokens~=md-comp-icon-button][data-width=narrow]]:[--m3-button-group-gap:max(12px,calc(48px-max(28px,calc(32px+var(--md-sys-density,0)*4px))))]',
      ],
    },
    {
      variant: 'standard',
      size: 'md',
      class: [
        'gap-(--m3-button-group-gap) [--m3-button-group-gap:8px]',
        'has-[[data-tokens~=md-comp-icon-button][data-width=narrow]]:[--m3-button-group-gap:max(8px,calc(var(--md-sys-density,0)*-4px))]',
      ],
    },
    { variant: 'standard', size: ['lg', 'xl'], class: 'gap-[8px]' },
  ],
  defaultVariants: { variant: 'standard', size: 'sm', overflow: false },
});
