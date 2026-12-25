'use client';

import { useLayoutEffect, useRef, useState, type RefObject } from 'react';

/**
 * One ref object for as long as the component lives, for an effect that keeps something between
 * renders: what had focus, a wait, a gesture under way. React Aria's `useObjectRef` returns
 * another object, for the same element, whenever the app passes another ref, and a function
 * written in the JSX (`ref={(element) => …}`, a form library's register function) is another one
 * on every render: an effect with that object in its dependencies started over then and lost it
 * (2026-12-24).
 */
export function useSteadyRef<T>(ref: RefObject<T | null>): RefObject<T | null> {
  const latest = useRef(ref);
  useLayoutEffect(() => {
    latest.current = ref;
  });
  const [steady] = useState<RefObject<T | null>>(() => ({
    get current() {
      return latest.current.current;
    },
  }));
  return steady;
}
