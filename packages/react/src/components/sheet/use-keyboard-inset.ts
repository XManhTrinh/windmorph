'use client';

import { useSyncExternalStore } from 'react';

/**
 * The parts of the VirtualKeyboard API (Chromium) read here; TypeScript's DOM types don't
 * include it.
 */
interface VirtualKeyboard extends EventTarget {
  /** `true` once the page has asked to lay the keyboard over its content. */
  overlaysContent: boolean;
  /** Where the keyboard is, in the window's coordinates; empty while it's closed. */
  readonly boundingRect: DOMRectReadOnly;
}

function virtualKeyboard(): VirtualKeyboard | undefined {
  return (navigator as Navigator & { virtualKeyboard?: VirtualKeyboard }).virtualKeyboard;
}

function subscribe(onChange: () => void) {
  const viewport = window.visualViewport;
  // Listened to whenever the API is there: an app can turn `overlaysContent` on at any time.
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
 * viewport keeps its size too, so the keyboard's own `boundingRect` gives its height
 * (2026-11-28). A zoomed page shrinks the visual viewport too, so only an unzoomed one counts
 * (2026-11-07).
 */
function getInset() {
  const viewport = window.visualViewport;
  if (viewport && Math.abs(viewport.scale - 1) > 0.01) return 0;
  const keyboard = virtualKeyboard();
  if (keyboard?.overlaysContent) return Math.max(0, Math.round(keyboard.boundingRect.height));
  if (!viewport) return 0;
  return Math.max(0, Math.round(window.innerHeight - viewport.offsetTop - viewport.height));
}

const getServerInset = () => 0;

/**
 * The on-screen keyboard's height over the window's bottom edge, in px, followed as it opens
 * and closes: from the VirtualKeyboard API's `boundingRect` (and its `geometrychange`
 * event) where the page lays the keyboard over its content (`navigator.virtualKeyboard
 * .overlaysContent`, Chromium), else from the visual viewport (its `resize` and `scroll`).
 * 0 on the server, with no keyboard, and while the page is pinch-zoomed.
 */
export function useKeyboardInset(): number {
  return useSyncExternalStore(subscribe, getInset, getServerInset);
}
