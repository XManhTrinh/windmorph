'use client';

import { createContext, useContext, useLayoutEffect, useState } from 'react';

// Line comments: the build keeps doc comments, and every overlay would carry them.

// What an overlay tells the overlays opened from inside it.
export interface OverlayNest {
  // Adds an overlay's wrapper to the overlay it was opened from, until the returned cleanup.
  nest: (wrapper: HTMLElement) => () => void;
  // Whether the overlay's own wrapper is in the document.
  isAttached: () => boolean;
  // Whether the overlay's modal effects are on (`useOverlayTurn`).
  on: boolean;
}

// The overlay around this one, if any.
export const OverlayNestContext = createContext<OverlayNest | null>(null);

// `value` as it was in the commit before, caught up before the page paints.
export function useLate<Value>(value: Value, first = value): Value {
  const [late, setLate] = useState(first);
  useLayoutEffect(() => setLate(value), [value]);
  return late;
}

// Whether an overlay's modal effects (React Aria's, Back's) may be on: from the commit after the
// overlay around it turned its own on. React runs an inner one's effects first, so where both ran
// in one commit the outer one ended on top and made the inner one inert: two that open together
// (a page that restores both from its address), and two whose effects run again together (a page
// an `<Activity>` hid, an outer one opened again while it left; 2026-12-26).
export function useOverlayTurn(): boolean {
  const parent = useContext(OverlayNestContext);
  const around = !parent || parent.on;
  const after = useLate(around, around && (!parent || parent.isAttached()));
  return around && after;
}

/**
 * The state to give React Aria's `useModalOverlay`, `usePopover` or `useOverlay` in the content of
 * an `Overlay`, so it keeps its place among nested ones: Escape closes the inner one first, also
 * after an `<Activity>` hid and showed both. It reads closed for a moment while they take their
 * order again, before the page paints, so keep `state` itself for what you render. Call it inside
 * the `Overlay`, not beside it.
 *
 * @example
 * const { popoverProps } = usePopover({ popoverRef, triggerRef }, useNestedOverlayState(state));
 */
export function useNestedOverlayState<State extends { isOpen: boolean }>(state: State): State {
  const on = useContext(OverlayNestContext)?.on ?? true;
  return on || !state.isOpen ? state : { ...state, isOpen: false };
}
