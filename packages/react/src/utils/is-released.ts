/**
 * Whether a mouse or a pen moves with its main button up: it was let go where the element never
 * heard it (outside, before a drag took the pointer), so the gesture it began there is over. A
 * touch only moves while it's down.
 */
export const isReleased = (event: { pointerType: string; buttons: number }): boolean =>
  (event.pointerType === 'mouse' || event.pointerType === 'pen') && (event.buttons & 1) === 0;
