'use client';

import { useCallback, useLayoutEffect, useRef, useState, type RefCallback } from 'react';
import { useLocale } from 'react-aria';

type Direction = 'ltr' | 'rtl';

/** Each document's one observer, and what to read again when a `dir` in it changes. */
const watched = new WeakMap<Document, { observer: MutationObserver; reads: Set<() => void> }>();

/**
 * Calls `read` when any `dir` in the page changes: the page's own, or one on a region around the
 * element. One observer for every component on the page, which costs nothing until then.
 */
function watchDir(page: Document, read: () => void): () => void {
  let watch = watched.get(page);
  if (!watch) {
    const reads = new Set<() => void>();
    const observer = new MutationObserver(() => reads.forEach((each) => each()));
    observer.observe(page, { attributes: true, attributeFilter: ['dir'], subtree: true });
    watch = { observer, reads };
    watched.set(page, watch);
  }
  const { observer, reads } = watch;
  reads.add(read);
  return () => {
    reads.delete(read);
    if (reads.size > 0) return;
    observer.disconnect();
    watched.delete(page);
  };
}

/**
 * The direction an element is laid out in, and the ref to put on it: the locale's until it's
 * attached, then its computed one, read again when a `dir` in the page or the locale changes
 * (2026-12-26: an app that switches between a left-to-right and a right-to-left language left the
 * arrow keys the old way round). A `direction` that CSS alone changes is read with the locale.
 */
export function useDomDirection(): [Direction, RefCallback<HTMLElement>] {
  const { locale, direction: localeDirection } = useLocale();
  const [direction, setDirection] = useState<Direction>(localeDirection);
  const elementRef = useRef<HTMLElement | null>(null);
  const lastRef = useRef<HTMLElement | null>(null);
  const read = useCallback(() => {
    if (!elementRef.current) return;
    setDirection(getComputedStyle(elementRef.current).direction === 'rtl' ? 'rtl' : 'ltr');
  }, []);
  // A component's inline ref calls it on every render, with null and then the same element: only
  // another element is read.
  const directionRef = useCallback<RefCallback<HTMLElement>>(
    (element) => {
      elementRef.current = element;
      if (!element || element === lastRef.current) return;
      lastRef.current = element;
      read();
    },
    [read],
  );
  useLayoutEffect(() => watchDir(elementRef.current?.ownerDocument ?? document, read), [read]);
  useLayoutEffect(read, [read, locale]);
  return [direction, directionRef];
}
