'use client';

import { createContext, useContext, useLayoutEffect, useState } from 'react';

// Line comments: the build keeps doc comments, and every overlay would carry them.

// What an overlay tells the overlays opened from inside it.
export interface OverlayNest {
  // Adds an overlay's wrapper to the overlay it was opened from, until the returned cleanup.
  nest: (wrapper: HTMLElement) => () => void;
  // Whether the overlay's own wrapper is in the document.
  isAttached: () => boolean;
}

// The overlay around this one, if any.
export const OverlayNestContext = createContext<OverlayNest | null>(null);

// Whether the overlay around this one is in the document, so this one may open over it. Only
// `false` for the first commit of two that open together (a page that restores both from its
// address): React puts the inner one's portal in the document first and runs its effects first, so
// the outer one ended on top and made it inert (2026-12-26). It opens in a second render, before
// the page paints.
export function useOverlayParentReady(): boolean {
  const parent = useContext(OverlayNestContext);
  const [ready, setReady] = useState(() => !parent || parent.isAttached());
  useLayoutEffect(() => {
    if (!ready) setReady(true);
  }, [ready]);
  return ready;
}
