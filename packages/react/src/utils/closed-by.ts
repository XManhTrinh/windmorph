/**
 * How a modal surface may be closed by the user, as HTML's `<dialog closedby>` names it:
 * `any` (Escape or a press outside), `closerequest` (Escape, the platform's close request,
 * only) or `none` (only by the app or the surface's own buttons).
 */
export type ClosedBy = 'any' | 'closerequest' | 'none';

/** React Aria's `useModalOverlay` options for a `closedBy` value. */
export function closedByOverlayOptions(closedBy: ClosedBy, isExiting: boolean) {
  return {
    isDismissable: closedBy === 'any' && !isExiting,
    isKeyboardDismissDisabled: closedBy === 'none',
  };
}

/**
 * Whether Back takes part for a surface with this `closeOnBack` and `closedBy`: as set, or,
 * left out, unless `closedBy` is `"none"` (the person may not close it). The one rule every
 * surface follows; `useCloseOnBack` applies it itself (docs/plans/close-on-back.md).
 */
export function closeOnBackEnabled(closeOnBack: boolean | undefined, closedBy: ClosedBy = 'any') {
  return closeOnBack ?? closedBy !== 'none';
}
