'use client';

import { useCallback, useLayoutEffect, useRef, useState, type RefCallback } from 'react';
import { useLocale } from 'react-aria';
import { watchDir } from '../utils/watch-dir';

type Direction = 'ltr' | 'rtl';

/**
 * The direction an element is laid out in, and the ref to put on it: the locale's until it's
 * attached, then its computed one, read again when a `dir` in the page or the locale changes
 * (2026-12-26: an app that switches between a left-to-right and a right-to-left language left the
 * arrow keys the old way round). A `direction` that CSS alone changes is read with the locale.
 */
export function useDomDirection(): [Direction, RefCallback<HTMLElement>] {
  const { locale, direction: localeDirection } = useLocale();
  // `null`: the element has none yet, so the locale's stands.
  const [direction, setDirection] = useState<Direction | null>(localeDirection);
  const elementRef = useRef<HTMLElement | null>(null);
  const lastRef = useRef<HTMLElement | null>(null);
  const connecting = useRef<{ element: HTMLElement; observer: ResizeObserver } | null>(null);
  const stopConnecting = useCallback(() => {
    connecting.current?.observer.disconnect();
    connecting.current = null;
  }, []);
  const read = useCallback(
    function readNow() {
      const element = elementRef.current;
      if (!element) return;
      const computed = getComputedStyle(element).direction;
      if (computed) {
        stopConnecting();
        lastRef.current = element;
        setDirection(computed === 'rtl' ? 'rtl' : 'ltr');
        return;
      }
      // Chromium computes none outside the document. Going into it gives the element a size.
      setDirection(null);
      if (connecting.current?.element === element || typeof ResizeObserver === 'undefined') return;
      stopConnecting();
      const observer = new ResizeObserver(readNow);
      observer.observe(element);
      connecting.current = { element, observer };
    },
    [stopConnecting],
  );
  // A component's inline ref calls it on every render, with null and then the same element: only
  // another element is read, or one that had no direction yet.
  const directionRef = useCallback<RefCallback<HTMLElement>>(
    (element) => {
      elementRef.current = element;
      if (element && element !== lastRef.current) read();
    },
    [read],
  );
  useLayoutEffect(() => watchDir(elementRef.current?.ownerDocument ?? document, read), [read]);
  useLayoutEffect(() => {
    read();
    return stopConnecting;
  }, [read, stopConnecting, locale]);
  return [direction ?? localeDirection, directionRef];
}
