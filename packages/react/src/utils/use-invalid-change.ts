'use client';

import { useLayoutEffect, useRef } from 'react';

/**
 * Tells the app that a typed field refuses its text, or no longer does: `true` with the reason as
 * `reason` becomes one or another, `false` with `null` as it goes. Nothing is said on the first
 * render or for the same reason again. A refused field that goes (unmounted, given a new `key`, or
 * hidden by an `Activity`) says `false` too, and `true` again once it shows again still refused: an
 * app whose Save waits for the field would wait for good for one that isn't there.
 *
 * Said in layout effects, so what the app sets is rendered before the next event: a tap's press,
 * which reads the text, and its click on the app's Save come in one task, and an update made in a
 * passive effect waits for the task after it.
 */
export function useInvalidChange<Reason extends string>(
  reason: Reason | null,
  onInvalidChange: ((invalid: boolean, reason: Reason | null) => void) | undefined,
) {
  const told = useRef<Reason | null>(null);
  const callback = useRef(onInvalidChange);
  // First, so the news goes to the app's latest callback.
  useLayoutEffect(() => {
    callback.current = onInvalidChange;
  });
  useLayoutEffect(() => {
    if (told.current === reason) return;
    told.current = reason;
    callback.current?.(reason !== null, reason);
  }, [reason]);
  // Of its own, so only the field going runs it, not each new reason.
  useLayoutEffect(
    () => () => {
      if (told.current === null) return;
      told.current = null;
      callback.current?.(false, null);
    },
    [],
  );
}
