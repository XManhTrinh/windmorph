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
  /** After `onHold`: the finger lifted, or the browser took the touch over (a scroll). */
  onLift: () => void;
}

/**
 * A finger held on an element ("tap and hold the element on mobile"), as its `onPointerDown`.
 *
 * The finger lifting, the browser taking the touch over (a scroll) or the finger moving away ends
 * the wait. React Aria's `useLongPress` learns of the lift from its whole press handling, whose
 * `click` a swipe never sends, so its wait ran on after the lift (2026-12-25).
 *
 * As there, the hold ends the element's own press with a `pointercancel`, its click does nothing
 * (a link isn't followed), the browser's context menu stays away and the element takes focus,
 * which browsers give on the lift. Its text isn't selected; React Aria turns that off for the
 * whole page on an iPhone, this for the element alone.
 */
export function useTouchHold({ disabled = false, onHold, onLift }: TouchHoldOptions) {
  /** The touch under way: `wait` until it is a hold, `all` until its late events are over. */
  const touch = useRef<{ wait: AbortController; all: AbortController } | null>(null);
  useLayoutEffect(() => {
    if (disabled) touch.current?.wait.abort();
  }, [disabled]);
  useLayoutEffect(() => () => touch.current?.all.abort(), []);

  return (event: ReactPointerEvent<HTMLElement>) => {
    const element = event.currentTarget;
    if (disabled || event.pointerType !== 'touch' || event.button !== 0) return;
    // From a portal inside the element (a menu it opened).
    if (!element.contains(event.target as Node)) return;

    touch.current?.all.abort();
    const wait = new AbortController();
    const all = new AbortController();
    touch.current = { wait, all };
    const { signal } = all;
    const { clientX, clientY, pointerId } = event;
    const view = element.ownerDocument.defaultView ?? window;
    // While the hold sends its own `pointercancel`, which isn't the lift.
    let ending = false;
    let held = false;
    let lifted = false;

    const timer = setTimeout(() => {
      wait.abort();
      ending = true;
      element.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true }));
      ending = false;
      held = true;
      element.addEventListener('click', (click) => click.preventDefault(), { once: true, signal });
      if (element.ownerDocument.activeElement !== element) element.focus({ preventScroll: true });
      onHold();
    }, HOLD_DELAY);
    wait.signal.addEventListener('abort', () => clearTimeout(timer));
    signal.addEventListener('abort', () => wait.abort());

    /** This finger's, or sent without an id by a component around it that takes the touch over. */
    const isOurs = (end: PointerEvent) => {
      if (end.pointerId === pointerId) return true;
      if (end.type !== 'pointercancel' || end.pointerId !== 0) return false;
      const { target } = end;
      return !(target instanceof Node) || target.contains(element) || element.contains(target);
    };
    const lift = (end: PointerEvent) => {
      if (ending || lifted || !isOurs(end)) return;
      lifted = true;
      wait.abort();
      const late = setTimeout(() => all.abort(), LATE_EVENTS);
      signal.addEventListener('abort', () => clearTimeout(late));
      if (held) onLift();
    };
    // Capturing: a component that stops the event still lets the hold end.
    view.addEventListener('pointerup', lift, { capture: true, signal });
    view.addEventListener('pointercancel', lift, { capture: true, signal });
    view.addEventListener(
      'pointermove',
      (move) => {
        if (move.pointerId !== pointerId) return;
        if (Math.hypot(move.clientX - clientX, move.clientY - clientY) > HOLD_SLOP) all.abort();
      },
      { capture: true, signal: wait.signal },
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
