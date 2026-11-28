'use client';

import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from 'react';

export type LaidOutDirection = 'ltr' | 'rtl';

const subscribeToNothing = () => () => {};
const serverDirection = (): LaidOutDirection => 'ltr';

/**
 * The laid-out direction of `ref`'s element (an overlay's trigger), for `toAriaPlacement`:
 * read once per open, not per render, since each read is a style recalculation. An overlay
 * that mounts as it opens leaves `open` at `true`; one that stays mounted between opens (a
 * menu's sheet) passes its open state, so each open reads the direction again, and a closed
 * one keeps the last open's for its exit. A trigger not attached yet is read in a layout
 * effect, before paint.
 */
export function useLaidOutDirection(ref: RefObject<Element | null>, open = true): LaidOutDirection {
  const read = useRef<LaidOutDirection | null>(null);
  // Set once the overlay has closed: its next open reads the direction again.
  const stale = useRef(false);
  const getSnapshot = useCallback((): LaidOutDirection => {
    if (open && (read.current === null || stale.current) && ref.current) {
      read.current = getComputedStyle(ref.current).direction === 'rtl' ? 'rtl' : 'ltr';
      stale.current = false;
    }
    return read.current ?? 'ltr';
  }, [ref, open]);
  const direction = useSyncExternalStore(subscribeToNothing, getSnapshot, serverDirection);
  const [, setAttached] = useState(0);
  useLayoutEffect(() => {
    if (!open) stale.current = true;
    else if ((read.current === null || stale.current) && ref.current) setAttached((n) => n + 1);
  }, [ref, open]);
  return direction;
}
