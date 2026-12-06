'use client';

import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { firstTabbable } from './focus';
import { focusInitially } from './initial-focus';

/** A dialog's scrolling region is focusable for the keyboard, but it isn't a control. */
const isScroller = (el: HTMLElement) => el.hasAttribute('data-scrollable');

/**
 * Focuses a modal surface's first interactive element (or, through `pick`, another one: a
 * dialog's least destructive action), or the panel when it has none. Focus already on a
 * control inside the panel (an `autoFocus` one) stays.
 */
function focusInside(panel: HTMLElement, pick: (first: HTMLElement) => HTMLElement) {
  const active = panel.ownerDocument.activeElement;
  if (active !== panel && active instanceof HTMLElement && panel.contains(active)) return;
  const first = firstTabbable(panel, isScroller);
  // Its tooltip stays closed: the surface moved focus there, not the person.
  focusInitially(first ? pick(first) : panel);
}

/**
 * Keeps focus in a surface when the control holding it leaves the page, such as a side sheet's
 * contextual close, which leaves with the contextual header it clears: focus moves to the
 * surface's first control, without its tooltip ({@link focusInitially}), since the surface
 * moved it, not the person, and the first Escape should close the surface. Focus would
 * otherwise drop to the page (a standard sheet) or reach that control through React Aria's
 * focus scope, a frame later, as keyboard focus that opens its tooltip (a modal one).
 *
 * The check runs in a mutation observer, so a control a child removes through its own state
 * counts too, and it runs before React Aria's frame. Focus that has moved somewhere real (a
 * menu or dialog opened from the surface, outside it) stays.
 */
export function useFocusAfterRemoval(panelRef: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const panel = panelRef.current;
    if (!enabled || !panel || typeof MutationObserver === 'undefined') return;
    const doc = panel.ownerDocument;
    let focused: Element | null = panel.contains(doc.activeElement) ? doc.activeElement : null;
    const onFocusIn = (event: FocusEvent) => {
      focused = event.target instanceof Element ? event.target : null;
    };
    const observer = new MutationObserver(() => {
      if (!focused || focused.isConnected || !panel.isConnected) return;
      focused = null;
      const active = doc.activeElement;
      if (active && active !== doc.body) return;
      focusInside(panel, (first) => first);
    });
    panel.addEventListener('focusin', onFocusIn);
    observer.observe(panel, { childList: true, subtree: true });
    return () => {
      panel.removeEventListener('focusin', onFocusIn);
      observer.disconnect();
    };
  }, [panelRef, enabled]);
}

/**
 * Gives a modal surface (Dialog, BottomSheet, SideSheet) its initial focus: its first
 * interactive element, not the panel (M3: "focus should automatically land on the first
 * interactive element"), whatever opened it.
 *
 * React Aria's `useDialog` focuses the panel as it mounts, unless something inside took
 * focus first. After a virtual click, though (a screen reader's, or Space on a native
 * checkbox or switch, whose click has no `detail`), it waits for the page's transitions to
 * end and gives up if focus moved meanwhile, so the panel may hold no focus at mount, and
 * focus can end on the page. So:
 * - the panel focused at mount: focus moves on at once;
 * - a control inside already focused: it stays;
 * - otherwise: at the end of the enter motion (every transition on the panel, its parts and
 *   its ancestors, the motion layers), unless focus is inside by then.
 *   With no motion (reduced motion, `instant`) that's the next frame.
 */
export function useFirstFocus(
  panelRef: RefObject<HTMLElement | null>,
  pick: (first: HTMLElement) => HTMLElement = (first) => first,
) {
  const latestPick = useRef(pick);
  useLayoutEffect(() => {
    latestPick.current = pick;
  });
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const active = panel.ownerDocument.activeElement;
    if (active === panel) {
      focusInside(panel, latestPick.current);
      return;
    }
    if (active instanceof HTMLElement && panel.contains(active)) return;
    let live = true;
    const frame = requestAnimationFrame(() => {
      const elements: Element[] = [...panel.children];
      for (let el: Element | null = panel; el; el = el.parentElement) elements.push(el);
      const view = panel.ownerDocument.defaultView;
      const transitions = elements.flatMap((element) => {
        if (typeof element.getAnimations !== 'function') return [];
        // Reading a style starts the transitions that haven't started yet.
        void view?.getComputedStyle(element).opacity;
        return element.getAnimations().filter((animation) => 'transitionProperty' in animation);
      });
      // A transition cut short (the surface closing while it enters) never finishes, so a
      // surface that leaves early takes no focus.
      Promise.all(transitions.map((transition) => transition.finished)).then(
        () => {
          if (live && panel.isConnected) focusInside(panel, latestPick.current);
        },
        () => undefined,
      );
    });
    return () => {
      live = false;
      cancelAnimationFrame(frame);
    };
  }, [panelRef]);
}
