import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

const hasDom = typeof document !== 'undefined';

/**
 * `findBy*` and `waitFor` give up after 1s by default, far inside the 20s test timeout. CI
 * runs every package's tests at once on two shared cores, where a lazily loaded part (a fresh
 * module graph after `vi.resetModules`) can take longer than that to arrive, so a test that
 * waits for one failed only under load. They wait up to 10s; a wait that passes returns as
 * soon as it does, and a test that needs a shorter bound still passes its own `timeout`.
 */
configure({ asyncUtilTimeout: 10_000 });

afterEach(() => {
  if (!hasDom) return;
  cleanup();
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.removeAttribute('data-mode');
  document.documentElement.removeAttribute('data-contrast');
  document.documentElement.removeAttribute('data-motion');
  document.cookie.split(';').forEach((cookie) => {
    const name = cookie.split('=')[0]?.trim();
    if (name) document.cookie = `${name}=; max-age=0; path=/`;
  });
  window.localStorage.clear();
});

/** jsdom has no matchMedia; tests drive it through `setMediaQueries`. */
const mediaState = new Map<string, boolean>();
const listeners = new Set<() => void>();

export function setMediaQueries(queries: Record<string, boolean>) {
  for (const [query, matches] of Object.entries(queries)) mediaState.set(query, matches);
  listeners.forEach((listener) => listener());
}

afterEach(() => mediaState.clear());

if (hasDom)
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      return mediaState.get(query) ?? false;
    },
    media: query,
    onchange: null,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    addListener: (listener: () => void) => listeners.add(listener),
    removeListener: (listener: () => void) => listeners.delete(listener),
    dispatchEvent: () => false,
  }));

/**
 * jsdom lays nothing out, so a Range has no rects. ProseMirror (in the rich-text editor)
 * measures one to scroll the cursor into view, sometimes after a test has finished; an
 * element's empty rects stand in.
 */
if (hasDom && !('getClientRects' in Range.prototype)) {
  Object.assign(Range.prototype, {
    getClientRects: () => document.createElement('span').getClientRects(),
    getBoundingClientRect: () => new DOMRect(),
  });
}

/** jsdom doesn't scroll, so an element has no `scrollIntoView`; the rich field calls it on focus. */
if (hasDom && !('scrollIntoView' in Element.prototype)) {
  Object.assign(Element.prototype, { scrollIntoView: () => undefined });
}

/**
 * jsdom knows one pointer, its mouse, so capturing the pointer of an event a test made up throws
 * as for one that has gone. Such a capture does nothing instead, as before jsdom 31 had these
 * methods; every other error stays.
 */
if (hasDom) {
  for (const name of ['setPointerCapture', 'releasePointerCapture'] as const) {
    if (!(name in Element.prototype)) continue;
    const original = Element.prototype[name];
    Element.prototype[name] = function (this: Element, pointerId: number) {
      try {
        original.call(this, pointerId);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === 'NotFoundError')) throw error;
      }
    };
  }
}

/**
 * jsdom (31) runs its animation frames from one timer of its own, and asks for a frame itself
 * when the page changes while something in it has focus. A frame asked for under fake timers was
 * lost with them: jsdom went on waiting for it, and no `requestAnimationFrame` ran again in that
 * file. The frame runs before the fake timers go.
 */
if (hasDom) {
  const useRealTimers = vi.useRealTimers;
  vi.useRealTimers = () => {
    if (vi.isFakeTimers()) vi.advanceTimersByTime(Math.ceil(1000 / 60));
    return useRealTimers();
  };
}

/**
 * jsdom has no idle periods. `requestIdleCallback` is stubbed so a callback runs only when a
 * test calls `runIdleCallbacks`: parts that preload when the browser is idle then load at a
 * moment the test picks, never partway through one that runs slowly.
 */
const idleCallbacks = new Map<number, IdleRequestCallback>();
let nextIdleHandle = 1;

/** Runs every pending `requestIdleCallback` callback, as an idle period would. */
export function runIdleCallbacks() {
  const callbacks = [...idleCallbacks.values()];
  idleCallbacks.clear();
  const deadline: IdleDeadline = { didTimeout: false, timeRemaining: () => 50 };
  callbacks.forEach((callback) => callback(deadline));
}

afterEach(() => idleCallbacks.clear());

if (hasDom) {
  vi.stubGlobal('requestIdleCallback', (callback: IdleRequestCallback) => {
    const handle = nextIdleHandle++;
    idleCallbacks.set(handle, callback);
    return handle;
  });
  vi.stubGlobal('cancelIdleCallback', (handle: number) => idleCallbacks.delete(handle));
}
