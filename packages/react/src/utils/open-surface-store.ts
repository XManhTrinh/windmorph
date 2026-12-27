'use client';

import { useLayoutEffect, type RefObject } from 'react';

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

export const surfaces = new Set<{ kind: OpenSurfaceKind; ref: ElementRef }>();
export const listeners = new Set<() => void>();
export const changed = () => {
  for (const listener of listeners) listener();
};

/**
 * Counts an overlay of your own among the library's, for `useModalOpen` and `useOpenPopupBoxes`,
 * while the component is mounted and `open` is true. The library's own do this themselves.
 *
 * @example
 * useOpenSurface('popup', popoverRef);
 */
export function useOpenSurface(kind: OpenSurfaceKind, ref: ElementRef, open = true) {
  useLayoutEffect(() => {
    if (!open) return;
    const surface = { kind, ref };
    surfaces.add(surface);
    changed();
    return () => {
      surfaces.delete(surface);
      changed();
    };
  }, [kind, ref, open]);
}
