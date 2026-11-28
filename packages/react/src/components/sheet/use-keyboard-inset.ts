'use client';

import { useSyncExternalStore } from 'react';

/**
 * The parts of the VirtualKeyboard API (Chromium) read here; TypeScript's DOM types don't
 * include it.
 */
interface VirtualKeyboard extends EventTarget {
  /** `true` once the page has asked to lay the keyboard over its content. */
  overlaysContent: boolean;
  /** Where the keyboard is, in the window's coordinates; empty (0 high) while it's closed. */
  readonly boundingRect: DOMRectReadOnly;
}

function virtualKeyboard(): VirtualKeyboard | undefined {
  return (navigator as Navigator & { virtualKeyboard?: VirtualKeyboard }).virtualKeyboard;
}

function subscribe(onChange: () => void) {
  const viewport = window.visualViewport;
  // Listened to whenever the API is there: an app can turn `overlaysContent` on at any time.
  // Turning it on fires no event of its own, but with the keyboard open the visual viewport
  // grows back to the window's size (its `resize`), and each reading checks the flag afresh.
  const keyboard = virtualKeyboard();
  viewport?.addEventListener('resize', onChange);
  viewport?.addEventListener('scroll', onChange);
  keyboard?.addEventListener('geometrychange', onChange);
  return () => {
    viewport?.removeEventListener('resize', onChange);
    viewport?.removeEventListener('scroll', onChange);
    keyboard?.removeEventListener('geometrychange', onChange);
  };
}

/**
 * How far the on-screen keyboard covers the bottom of the window, in px. Phone browsers lay a
 * keyboard over the page without resizing it (Chrome's default `interactive-widget`), so an
 * element fixed to the window's bottom sits behind it; the visual viewport shrinks instead.
 * Where the page has set the VirtualKeyboard API's `overlaysContent` (Chromium), the visual
 * viewport keeps its size too, so the keyboard's own `boundingRect` places it: the inset is
 * from its top edge to the window's bottom, so a floating or split keyboard that isn't at the
 * bottom still clears what's fixed there (2026-11-28). A zoomed page shrinks the visual
 * viewport too, so only an unzoomed one counts (2026-11-07).
 */
function getInset() {
  const viewport = window.visualViewport;
  if (viewport && Math.abs(viewport.scale - 1) > 0.01) return 0;
  const keyboard = virtualKeyboard();
  if (keyboard?.overlaysContent) {
    const rect = keyboard.boundingRect;
    if (rect.height <= 0) return 0;
    const covered = Math.min(window.innerHeight, window.innerHeight - rect.top);
    return Math.max(0, Math.round(covered));
  }
  if (!viewport) return 0;
  return Math.max(0, Math.round(window.innerHeight - viewport.offsetTop - viewport.height));
}

const getServerInset = () => 0;

/**
 * How far the on-screen keyboard covers the window's bottom edge, in px, followed as it opens
 * and closes: where the page lays the keyboard over its content (`navigator.virtualKeyboard
 * .overlaysContent`, Chromium), the distance from the top of the VirtualKeyboard API's
 * `boundingRect` to the window's bottom (at most the window's height; 0 for an empty rect),
 * so a floating keyboard partway up the screen counts from its top edge; else from the
 * visual viewport. It reads again on the keyboard's `geometrychange` and the visual
 * viewport's `resize` and `scroll`, which also catches `overlaysContent` turned on or off
 * while the keyboard is open. 0 on the server, with no keyboard, and while the page is
 * pinch-zoomed.
 */
export function useKeyboardInset(): number {
  return useSyncExternalStore(subscribe, getInset, getServerInset);
}
