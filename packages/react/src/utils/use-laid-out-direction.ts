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
 * read once per mount (overlays mount as they open), not per render, since each read is a
 * style recalculation. A trigger not attached yet is read in a layout effect, before paint.
 */
export function useLaidOutDirection(ref: RefObject<Element | null>): LaidOutDirection {
  const read = useRef<LaidOutDirection | null>(null);
  const getSnapshot = useCallback((): LaidOutDirection => {
    if (read.current === null && ref.current) {
      read.current = getComputedStyle(ref.current).direction === 'rtl' ? 'rtl' : 'ltr';
    }
    return read.current ?? 'ltr';
  }, [ref]);
  const direction = useSyncExternalStore(subscribeToNothing, getSnapshot, serverDirection);
  const [, setAttached] = useState(false);
  useLayoutEffect(() => {
    if (read.current === null && ref.current) setAttached(true);
  }, [ref]);
  return direction;
}
