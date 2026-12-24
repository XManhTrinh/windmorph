'use client';

import { useEffect, type RefObject } from 'react';
import { focusInside } from './use-first-focus';
import { useSteadyRef } from './use-steady-ref';

const first = (el: HTMLElement) => el;

/** The open popup (a menu, a listbox) of a trigger: what its `aria-controls` names while expanded. */
function popupOf(el: Element): Element | null {
  const id = el.getAttribute('aria-controls')?.split(' ')[0];
  return el.getAttribute('aria-expanded') === 'true' && id
    ? el.ownerDocument.getElementById(id)
    : null;
}

/**
 * Keeps focus in a surface when the control holding it leaves the page, such as a side sheet's
 * contextual close, which leaves with the contextual header it clears, or a dialog's step that
 * replaces its buttons: focus moves to the surface's first control (or, through `pick`, the one
 * its initial focus would take: a dialog's least destructive action), without its tooltip
 * (`focusInitially`), since the surface moved it, not the person, and the first Escape should
 * close the surface. Focus would otherwise drop to the page (a standard sheet) or reach that
 * control through React Aria's focus scope, a frame later, as keyboard focus that opens its
 * tooltip (a modal one).
 *
 * A trigger that leaves while its popup holds focus (a row's menu whose Remove removes the row
 * and closes the menu) counts too: focus going into the popup its `aria-controls` names doesn't
 * end the watch.
 *
 * The check runs after the mutation observers (a control a child removes through its own state
 * counts too), so a part that recovers its own focus first (a chip set moving to the next chip)
 * keeps it, and before React Aria's frame. Focus that has moved somewhere real (a menu or dialog
 * opened from the surface, outside it), or that the person took off the surface (a press on
 * the page beside a standard sheet), stays.
 */
export function useFocusAfterRemoval(
  surfaceRef: RefObject<HTMLElement | null>,
  enabled: boolean,
  pick: (first: HTMLElement) => HTMLElement = first,
) {
  // The render that takes the control away can bring another ref of the app's.
  const panelRef = useSteadyRef(surfaceRef);
  useEffect(() => {
    const panel = panelRef.current;
    if (!enabled || !panel || typeof MutationObserver === 'undefined') return;
    const doc = panel.ownerDocument;
    let focused: Element | null = panel.contains(doc.activeElement) ? doc.activeElement : null;
    const onFocusIn = (event: FocusEvent) => {
      focused = event.target instanceof Element ? event.target : null;
    };
    // Focus leaving an element that stays on the page was moved by the person, not a removal
    // (some browsers fire focusout on a removed element too, which is still the removal's),
    // unless it went into the element's open popup.
    const onFocusOut = (event: FocusEvent) => {
      const { target, relatedTarget } = event;
      const intoPopup =
        target instanceof Element &&
        relatedTarget instanceof Node &&
        popupOf(target)?.contains(relatedTarget) === true;
      queueMicrotask(() => {
        if (target === focused && target instanceof Element && target.isConnected && !intoPopup)
          focused = null;
      });
    };
    const restore = () => {
      if (!focused || focused.isConnected || !panel.isConnected) return;
      focused = null;
      const active = doc.activeElement;
      if (active && active !== doc.body) return;
      focusInside(panel, pick);
    };
    // After every observer's callback for this change, so a part's own recovery runs first.
    const observer = new MutationObserver(() => queueMicrotask(restore));
    panel.addEventListener('focusin', onFocusIn);
    panel.addEventListener('focusout', onFocusOut);
    observer.observe(panel, { childList: true, subtree: true });
    return () => {
      panel.removeEventListener('focusin', onFocusIn);
      panel.removeEventListener('focusout', onFocusOut);
      observer.disconnect();
    };
  }, [panelRef, enabled, pick]);
}
