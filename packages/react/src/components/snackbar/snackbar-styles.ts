import { tv, type VariantProps } from '../../utils/tv';

/*
 * Values follow Compose Material 3 (Snackbar.kt with its styling fix, SnackbarHost.kt,
 * SnackbarTokens): `inverse-surface` at level 3 with 4px corners, up to 600px wide and at
 * least 48px tall, `body-medium` `inverse-on-surface` text with 16px before it and 14px
 * above and below, an `inverse-primary` text-button action and an `inverse-on-surface`
 * dismiss icon button; 8px after the action when there is no dismiss button. On a new
 * line, the actions sit at the end, 4px from the bottom. The host pads each snackbar by
 * 12px and fades it on fast effects while it expands upward from the bottom edge on fast
 * spatial (a clip-path reveal: the spec avoids scale and z-axis motion, and "a snackbar at
 * the bottom of the screen expands upwards"). The clip rests 32px outside the box so the
 * shadow shows; reduced motion keeps only the fade.
 *
 * The colours, corners and shadow come from the snackbar's component tokens
 * (`snackbar-tokens.ts`, `--md-comp-snackbar-*`); the root carries
 * `data-tokens="md-comp-snackbar"`, and the parts read one private variable each. A consumer
 * class (`bg-surface-container`) still wins.
 * Every class is written out in full so Tailwind can find it.
 */

/** Variant definitions for {@link Snackbar}; extend them to add variants. */
export const snackbarStyles = tv({
  slots: {
    root: [
      'flex w-full max-w-[600px] min-h-[48px] ps-[16px]',
      'rounded-[var(--_md-comp-snackbar-container-shape)] bg-[var(--_md-comp-snackbar-container-color)]',
      'text-body-medium text-[color:var(--_md-comp-snackbar-supporting-text-color)]',
      'shadow-[shadow:var(--_md-comp-snackbar-container-elevation)]',
      // Forced colours drop the fill and shadow, so the snackbar draws its edge instead.
      'forced-colors:outline-solid forced-colors:outline-1 forced-colors:outline-[CanvasText]',
    ],
    message: 'min-w-0',
    actions: 'flex shrink-0 items-center',
    // The focus ring is `inverse-primary` (3:1 or more on `inverse-surface`, WCAG 1.4.11): the
    // default `secondary` is a colour for the page, 2.04:1 here in light mode and 1.32:1 in dark.
    action: [
      'text-[color:var(--_md-comp-snackbar-action-label-text-color)]',
      '[--_wm-focus-ring-color:var(--md-sys-color-inverse-primary)]',
    ],
    dismiss: [
      'text-[color:var(--_md-comp-snackbar-icon-color)]',
      '[--_wm-focus-ring-color:var(--md-sys-color-inverse-primary)]',
    ],
  },
  variants: {
    newLine: {
      false: { root: 'items-center', message: 'flex-1 py-[14px]' },
      true: {
        root: 'flex-col',
        message: 'py-[14px] pe-[16px]',
        actions: 'self-end pb-[4px]',
      },
    },
    dismissible: { true: {}, false: {} },
  },
  compoundVariants: [
    { newLine: false, dismissible: false, class: { root: 'pe-[8px]', message: 'pe-[8px]' } },
    { newLine: true, dismissible: false, class: { actions: 'pe-[8px]' } },
  ],
  defaultVariants: { newLine: false, dismissible: false },
});

/** Variant definitions for {@link SnackbarHost}. */
export const snackbarHostStyles = tv({
  slots: {
    // The snackbar layer, above dialogs, sheets and menus, as a dialog's full-window layer
    // carries the dialog layer; an app's `z-*` replaces it. Only the snackbars take presses:
    // the row around one (the host spans the window when it's fixed to an edge) lets them
    // through to the page, or to an open overlay's scrim.
    root: 'pointer-events-none z-(--md-sys-z-snackbar) grid justify-items-center',
    item: [
      'col-start-1 row-start-1 flex w-full justify-center p-[12px] opacity-100 *:pointer-events-auto',
      '[clip-path:inset(-32px)] starting:[clip-path:inset(100%_-32px_-32px_-32px)] data-exiting:[clip-path:inset(100%_-32px_-32px_-32px)]',
      '[transition-property:opacity,clip-path] motion-reduce:[transition-property:opacity]',
      '[transition-duration:var(--md-sys-motion-spring-effects-fast-duration),var(--md-sys-motion-spring-spatial-fast-duration)]',
      '[transition-timing-function:var(--md-sys-motion-spring-effects-fast-easing),var(--md-sys-motion-spring-spatial-fast-easing)]',
      'starting:opacity-0 data-exiting:opacity-0',
    ],
  },
});

/**
 * The variants of {@link snackbarStyles}, for building on its styles. They are the recipe's keys, not
 * component props: their names (`hasIcon`, `isOpen`…) follow the classes and may change.
 */
export type SnackbarStyleProps = VariantProps<typeof snackbarStyles>;
