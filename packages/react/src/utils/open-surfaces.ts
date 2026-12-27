'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { changed, listeners, surfaces, type ElementRef } from './open-surface-store';

/** The native `<dialog>`s opened with `showModal()`. */
function nativeModals(): Element[] {
  return [...document.querySelectorAll('dialog[open]')].filter((dialog) => {
    try {
      return dialog.matches(':modal');
    } catch {
      // A browser without the selector.
      return false;
    }
  });
}

// One observer for every component that asks, as no event says that a native dialog opened.
let watcher: MutationObserver | undefined;
let watching = 0;
function watchNative() {
  watcher?.observe(document, {
    subtree: true,
    attributes: true,
    attributeFilter: ['open'],
    // One taken out of the page while it is open changes no attribute.
    childList: nativeModals().length > 0,
  });
}

function subscribeToModals(listener: () => void) {
  listeners.add(listener);
  watching += 1;
  if (watching === 1) {
    watcher = new MutationObserver(() => {
      watchNative();
      changed();
    });
    watchNative();
  }
  return () => {
    listeners.delete(listener);
    watching -= 1;
    if (watching > 0) return;
    watcher?.disconnect();
    watcher = undefined;
  };
}

const closed = () => false;

/**
 * Whether a modal is open: a dialog, a modal sheet or another surface of the library that holds
 * the page until it is closed, or a native `<dialog>` opened with `showModal()`. For something
 * that floats over the page and shouldn't cover one, such as a small video in the browser's top
 * layer. `false` on the server.
 *
 * @param around An element that a modal may hold: one that does isn't over it, and doesn't count.
 *
 * @example
 * const covered = useModalOpen(playerRef);
 */
export function useModalOpen(around?: ElementRef): boolean {
  const isOpen = useCallback(() => {
    const inside = around?.current ?? null;
    const over = (modal: Element | null) => !inside || !modal?.contains(inside);
    for (const { kind, ref } of surfaces) if (kind === 'modal' && over(ref.current)) return true;
    return nativeModals().some(over);
  }, [around]);
  return useSyncExternalStore(subscribeToModals, isOpen, closed);
}

const NONE: readonly DOMRectReadOnly[] = [];
const SIDES = ['left', 'top', 'width', 'height'] as const;
const same = (a: readonly DOMRectReadOnly[], b: readonly DOMRectReadOnly[]) =>
  a.length === b.length &&
  a.every((box, index) => SIDES.every((side) => box[side] === b[index]![side]));

/** Calls `read` whenever one of the elements may have moved or changed size. */
function follow(elements: readonly Element[], read: () => void) {
  const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(read);
  // React Aria places a popup by its style.
  const styles = new MutationObserver(read);
  for (const element of elements) {
    sizes?.observe(element);
    styles.observe(element, { attributes: true, attributeFilter: ['style', 'class'] });
  }
  const options = { capture: true, passive: true };
  const events = ['scroll', 'resize', 'transitionend'];
  for (const event of events) window.addEventListener(event, read, options);
  return () => {
    sizes?.disconnect();
    styles.disconnect();
    for (const event of events) window.removeEventListener(event, read, options);
  };
}

/**
 * The box in the window of each menu, list of options, docked picker or other popup of the library
 * that is open, kept up to date as they move: for something that floats over the page and should
 * keep clear of them. Tooltips and snackbars aren't among them. The same boxes give the same list.
 *
 * @param enabled Whether to watch at all; `false` gives an empty list. @default true
 *
 * @example
 * const boxes = useOpenPopupBoxes(floating);
 */
export function useOpenPopupBoxes(enabled = true): readonly DOMRectReadOnly[] {
  const [boxes, setBoxes] = useState(NONE);
  useEffect(() => {
    if (!enabled) return;
    let frame: number | undefined;
    let leave: (() => void) | undefined;
    const popups = () =>
      [...surfaces].flatMap(({ kind, ref }) =>
        kind === 'popup' && ref.current ? ref.current : [],
      );
    // Before the next paint: a popup that has just opened isn't placed yet.
    const read = () => {
      frame ??= requestAnimationFrame(() => {
        frame = undefined;
        const now = popups()
          .map((popup) => popup.getBoundingClientRect())
          .filter(({ width, height }) => width > 0 && height > 0);
        setBoxes((last) => (same(last, now) ? last : now));
      });
    };
    const start = () => {
      leave?.();
      const open = popups();
      leave = open.length > 0 ? follow(open, read) : undefined;
      read();
    };
    listeners.add(start);
    start();
    return () => {
      listeners.delete(start);
      leave?.();
      if (frame !== undefined) cancelAnimationFrame(frame);
      setBoxes(NONE);
    };
  }, [enabled]);
  return enabled ? boxes : NONE;
}
