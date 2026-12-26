'use client';

import { useEffect, useRef } from 'react';

/**
 * Tells the app that a typed field refuses its text, or no longer does: `true` with the reason as
 * `reason` becomes one or another, `false` with `null` as it goes. Nothing is said on the first
 * render, for the same reason again or as the field leaves the page.
 */
export function useInvalidChange<Reason extends string>(
  reason: Reason | null,
  onInvalidChange: ((invalid: boolean, reason: Reason | null) => void) | undefined,
) {
  const told = useRef<Reason | null>(null);
  const callback = useRef(onInvalidChange);
  useEffect(() => {
    callback.current = onInvalidChange;
  });
  useEffect(() => {
    if (told.current === reason) return;
    told.current = reason;
    callback.current?.(reason !== null, reason);
  }, [reason]);
}
