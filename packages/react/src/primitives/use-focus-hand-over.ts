'use client';

import { useCallback, useRef, type RefObject } from 'react';

/**
 * A ref for a link whose element may be another one once it goes nowhere: the app's own link gives
 * way to a plain `<a>`, still a tab stop. Focus goes on to the new element, so the keyboard keeps
 * its place. It sets `ref` too.
 */
export function useFocusHandOver<E extends HTMLElement>(ref: RefObject<E | null>) {
  const focused = useRef<E | null>(null);
  return useCallback(
    (node: E | null) => {
      ref.current = node;
      const before = focused.current;
      focused.current = null;
      // Not the same one back after its page was hidden, nor once focus is somewhere else.
      if (node && before && before !== node) {
        const now = node.ownerDocument.activeElement;
        if (!now || now === node.ownerDocument.body) node.focus({ preventScroll: true });
      }
      return () => {
        if (node && node === node.ownerDocument.activeElement) focused.current = node;
        ref.current = null;
      };
    },
    [ref],
  );
}
