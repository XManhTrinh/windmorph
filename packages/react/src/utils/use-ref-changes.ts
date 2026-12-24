'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';

/**
 * How many times the element in an app's `ref` has changed, for an effect that reads it and
 * would keep the first one: a list that mounts once its data is there, or that is replaced by
 * another. A ref tells nobody that it changed, so it's looked at after each render.
 */
export function useRefChanges(ref: RefObject<Element | null> | undefined): number {
  const [changes, setChanges] = useState(0);
  const seen = useRef<Element | null | undefined>(undefined);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- no value says that a ref changed, and a second run finds the same element.
  useEffect(() => {
    const element = ref?.current ?? null;
    // The first one is what the effect itself reads.
    if (seen.current !== undefined && seen.current !== element) setChanges((count) => count + 1);
    seen.current = element;
  });
  return changes;
}
