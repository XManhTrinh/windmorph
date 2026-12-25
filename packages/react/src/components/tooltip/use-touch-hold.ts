import { useLayoutEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';

/** How long a finger holds an element before its tooltip shows, as React Aria's long press. */
const HOLD_DELAY = 500;

/** How far a held finger may drift, in px. Past it, it's a swipe or a drag. */
const HOLD_SLOP = 10;

/**
 * How long after the finger lifts the browser may still send the hold's `click` or `contextmenu`,
 * as in React Aria's long press.
 */
const LATE_EVENTS = 100;

export interface TouchHoldOptions {
  disabled?: boolean;
  /** The finger has held the element for 500ms. It is still down. */
  onHold: () => void;
}

/**
 * A finger held on an element ("tap and hold the element on mobile"), as its `onPointerDown`.
 *
 * The finger lifting, the browser taking the touch over (a scroll) or the finger moving away ends
 * the wait. React Aria's `useLongPress` learns of the lift from its whole press handling, whose
 * `click` a swipe never sends, so its wait ran on after the lift (2026-12-25).
 *
 * The rest is what `useLongPress` does: the hold ends the element's own press with a
 * `pointercancel`, its click does nothing (a link isn't followed), the browser's context menu and
 * text selection stay away, and the element takes focus, which browsers give on the lift.
 */
export function useTouchHold({ disabled = false, onHold }: TouchHoldOptions) {
  const hold = useRef<AbortController | null>(null);
  useLayoutEffect(() => {
    if (disabled) hold.current?.abort();
  }, [disabled]);
  useLayoutEffect(() => () => hold.current?.abort(), []);

  return (event: ReactPointerEvent<HTMLElement>) => {
    const element = event.currentTarget;
    if (disabled || event.pointerType !== 'touch' || event.button !== 0) return;
    // From a portal inside the element (a menu it opened).
    if (!element.contains(event.target as Node)) return;

    hold.current?.abort();
    const controller = new AbortController();
    hold.current = controller;
    const { signal } = controller;
    // The wait alone, which the finger moving away ends too.
    const waiting = new AbortController();
    const { clientX, clientY } = event;
    const view = element.ownerDocument.defaultView ?? window;

    const timer = setTimeout(() => {
      waiting.abort();
      element.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true }));
      // Listened to from here, so the cancel above isn't read as the lift.
      listenForLift();
      element.addEventListener('click', (click) => click.preventDefault(), { once: true, signal });
      if (element.ownerDocument.activeElement !== element) element.focus({ preventScroll: true });
      onHold();
    }, HOLD_DELAY);
    waiting.signal.addEventListener('abort', () => clearTimeout(timer));
    signal.addEventListener('abort', () => waiting.abort());

    const onLift = () => {
      waiting.abort();
      const late = setTimeout(() => controller.abort(), LATE_EVENTS);
      signal.addEventListener('abort', () => clearTimeout(late));
    };
    // Capturing: a component that stops the event still lets the wait end.
    const listenForLift = () => {
      view.addEventListener('pointerup', onLift, { once: true, capture: true, signal });
      view.addEventListener('pointercancel', onLift, { once: true, capture: true, signal });
    };
    const lifted = { once: true, capture: true, signal: waiting.signal };
    view.addEventListener('pointerup', onLift, lifted);
    view.addEventListener('pointercancel', onLift, lifted);
    view.addEventListener(
      'pointermove',
      (move) => {
        if (Math.hypot(move.clientX - clientX, move.clientY - clientY) > HOLD_SLOP) {
          controller.abort();
        }
      },
      { capture: true, signal: waiting.signal },
    );
    element.addEventListener('contextmenu', (menu) => menu.preventDefault(), {
      once: true,
      signal,
    });

    // A pressable element (a button) turns its text selection off itself, and back on.
    // Safari knows the prefixed property alone.
    const property = 'userSelect' in element.style ? 'userSelect' : 'webkitUserSelect';
    if (element.style[property] !== 'none') {
      const before = element.style[property];
      element.style[property] = 'none';
      signal.addEventListener('abort', () => {
        element.style[property] = before;
        if (element.getAttribute('style') === '') element.removeAttribute('style');
      });
    }
  };
}
