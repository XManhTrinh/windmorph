'use client';

import { useLayoutEffect, useState, type RefObject } from 'react';

/*
 * What is open over the page (docs/plans/open-surfaces.md): every modal and popup of the library
 * is in one store while it is mounted, its exit included. Kept apart from what reads it
 * (`open-surfaces.ts`), so a dialog or a menu doesn't carry that.
 */

/**
 * `modal`: holds the page until it is closed (a dialog, a modal sheet). `popup`: lies over a part
 * of it (a menu, a list of options).
 */
export type OpenSurfaceKind = 'modal' | 'popup';

export type ElementRef = RefObject<Element | null>;

export interface OpenSurface {
  kind: OpenSurfaceKind;
  ref: ElementRef;
  // Its element as its component last committed. A reader takes the ref's own, which may be newer.
  element?: Element | null;
  // Its place among those opened so far, from 1; 0 while it is closed.
  order: number;
}

export const surfaces = new Set<OpenSurface>();
let opened = 0;
export const listeners = new Set<() => void>();
export const changed = () => {
  for (const listener of listeners) listener();
};

/**
 * Counts an overlay of your own among the library's, for `useModalOpen` and `useOpenPopupBoxes`,
 * while the component is mounted and `open` is true. The library's own do this themselves. `ref` may
 * be another object in every render, and its element may come late or be replaced.
 *
 * @example
 * useOpenSurface('popup', popoverRef);
 */
export function useOpenSurface(kind: OpenSurfaceKind, ref: ElementRef, open = true) {
  const [surface] = useState<OpenSurface>(() => ({ kind, ref, order: 0 }));
  useLayoutEffect(() => {
    const { element } = surface;
    surface.ref = ref;
    surface.element = ref.current;
    if (surface.element !== element) changed();
  });
  useLayoutEffect(() => {
    surface.kind = kind;
    // Kept while effects run again, an inner surface's before the one around it (an `<Activity>`).
    surface.order = open ? surface.order || ++opened : 0;
    if (!open) return;
    surfaces.add(surface);
    changed();
    return () => {
      surfaces.delete(surface);
      changed();
    };
  }, [surface, kind, open]);
}
