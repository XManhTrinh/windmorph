'use client';

import { useEffect, useRef, type RefObject } from 'react';

/**
 * An effect for the element an app's `ref` holds, which can mount later (a list that waits for
 * its data) or be replaced by another. A ref tells nobody that it changed, so it's looked at
 * after each render, and `effect` starts over only for another element or changed `deps`. It
 * renders nothing again by itself: in a page that mounts a new list on every render, that
 * would never end.
 */
export function useElementEffect(
  ref: RefObject<HTMLElement | null> | undefined,
  effect: (element: HTMLElement | null) => (() => void) | void,
  deps: readonly unknown[],
) {
  const running = useRef<{
    element: HTMLElement | null;
    deps: readonly unknown[];
    stop: (() => void) | void;
  } | null>(null);
  useEffect(() => {
    const element = ref?.current ?? null;
    const last = running.current;
    if (last?.element === element && last.deps.every((dep, index) => Object.is(dep, deps[index])))
      return;
    last?.stop?.();
    running.current = { element, deps, stop: effect(element) };
  });
  useEffect(
    () => () => {
      running.current?.stop?.();
      running.current = null;
    },
    [],
  );
}
