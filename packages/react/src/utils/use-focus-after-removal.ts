'use client';

import { useEffect, type RefObject } from 'react';
import { focusInside } from './use-first-focus';

/**
 * Keeps focus in a surface when the control holding it leaves the page, such as a side sheet's
 * contextual close, which leaves with the contextual header it clears: focus moves to the
 * surface's first control, without its tooltip (`focusInitially`), since the surface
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
