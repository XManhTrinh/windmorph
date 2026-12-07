import { fireEvent, render, screen } from '@testing-library/react';
import { StrictMode, useRef } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetCloseOnBackForTests, useCloseOnBack } from './close-on-back';
import { useScrollRestoration } from './use-scroll-restoration';

function Pane({ pageKey, holdFor }: { pageKey: string; holdFor?: number }) {
  const ref = useRef<HTMLElement>(null);
  useScrollRestoration(ref, { pageKey, ...(holdFor !== undefined && { holdFor }) });
  return <main ref={ref} data-testid="pane" />;
}

const pane = () => screen.getByTestId('pane');

/** A page with a dialog that adds a history entry while open (`useCloseOnBack`). */
function PaneWithOverlay({ pageKey, open }: { pageKey: string; open: boolean }) {
  useCloseOnBack({ open, onClose: () => {} });
  return <Pane pageKey={pageKey} />;
}

/** The Navigation API's target, stubbed: jsdom has none. */
let navigation: EventTarget;

/** Back or forward, as the Navigation API reports it before the page changes. */
const traverse = (hashChange = false) =>
  navigation.dispatchEvent(
    Object.assign(new Event('navigate'), { navigationType: 'traverse', hashChange }),
  );

/** How the document was loaded, and at which address, as `performance` reports it. */
const loadedBy = (type: string) =>
  vi
    .spyOn(performance, 'getEntriesByType')
    .mockReturnValue([{ type, name: location.href } as unknown as PerformanceEntry]);

/** What is kept in storage, by page. */
const stored = (): Record<string, number> =>
  JSON.parse(sessionStorage.getItem('windmorph-scroll') ?? '{}') as Record<string, number>;

/** The server's HTML for a page, its element at `top` before hydration; returns its container. */
function serverPage(pageKey: string, top: number) {
  const container = document.body.appendChild(document.createElement('div'));
  container.innerHTML = renderToString(<Pane pageKey={pageKey} />);
  container.querySelector('main')!.scrollTop = top;
  return container;
}

/** Page `/a` back through history at 300, its position held; returns `rerender`. */
function restoredA(holdFor?: number) {
  const { rerender } = render(<Pane pageKey="/a" holdFor={holdFor} />);
  pane().scrollTop = 300;
  fireEvent.pointerDown(document.body);
  rerender(<Pane pageKey="/b" holdFor={holdFor} />);
  traverse();
  rerender(<Pane pageKey="/a" holdFor={holdFor} />);
  expect(pane().scrollTop).toBe(300);
  return rerender;
}

const address = location.href;

/** One animation frame of the hold. */
const frame = () => vi.advanceTimersByTime(20);

beforeEach(() => {
  sessionStorage.clear();
  navigation = new EventTarget();
  vi.stubGlobal('navigation', navigation);
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  history.replaceState(null, '', address);
});

describe('useScrollRestoration', () => {
  it('starts a new page at its top, and restores each page on back and forward', () => {
    const { rerender } = render(<Pane pageKey="/a" />);
    pane().scrollTop = 300;
    fireEvent.pointerDown(document.body);
    rerender(<Pane pageKey="/b" />);
    expect(pane().scrollTop).toBe(0);

    pane().scrollTop = 120;
    traverse();
    rerender(<Pane pageKey="/a" />);
    expect(pane().scrollTop).toBe(300);

    traverse();
    rerender(<Pane pageKey="/b" />);
    expect(pane().scrollTop).toBe(120);
  });

  it('keeps the position of a page left by a press made before it listened, as before hydration', () => {
    // The person scrolls the server's page and presses a link before hydration, when the hook
    // hears nothing.
    const container = serverPage('/a', 1218);
    fireEvent.pointerDown(document.body);
    // React hydrates, then delivers the press: the router goes to the next page.
    const { rerender } = render(<Pane pageKey="/a" />, { container, hydrate: true });
    rerender(<Pane pageKey="/b" />);
    expect(pane().scrollTop).toBe(0);
    expect(stored()['/a']).toBe(1218);
    traverse();
    rerender(<Pane pageKey="/a" />);
    expect(pane().scrollTop).toBe(1218);
  });

  it('leaves a reloaded page where the person scrolled it before hydration', () => {
    sessionStorage.setItem('windmorph-scroll', JSON.stringify({ '/a': 300 }));
    loadedBy('reload');
    // The person scrolls the server's page before the hook could hear it.
    render(<Pane pageKey="/a" />, { container: serverPage('/a', 120), hydrate: true });
    expect(pane().scrollTop).toBe(120);
    expect(stored()['/a']).toBe(120);
    // Nothing is held, so a scroll that goes on after hydration isn't fought.
    pane().scrollTop = 160;
    frame();
    expect(pane().scrollTop).toBe(160);
  });

  it('holds a reloaded page that is already at its position, give or take a fraction', () => {
    // Kept from a zoomed page, where positions have fractions; the element is a fraction off.
    sessionStorage.setItem('windmorph-scroll', JSON.stringify({ '/a': 300.4 }));
    loadedBy('reload');
    render(<Pane pageKey="/a" />, { container: serverPage('/a', 300), hydrate: true });
    pane().scrollTop = 0;
    frame();
    expect(pane().scrollTop).toBe(300.4);
  });

  /** Reloaded page `/a`, kept at 300, hydrated inside `event` on the server's page at its top. */
  function hydratedInside(event: Event) {
    sessionStorage.setItem('windmorph-scroll', JSON.stringify({ '/a': 300 }));
    loadedBy('reload');
    const container = serverPage('/a', 0);
    // React hydrates at once inside a press or key on the server's page, then delivers it.
    const hydrate = () => render(<Pane pageKey="/a" />, { container, hydrate: true });
    document.addEventListener(event.type, hydrate, { once: true });
    // Dispatched outside `act`, so the hydration's own `act` commits within the event.
    pane().dispatchEvent(event);
  }

  it.each([
    ['a press', new PointerEvent('pointerdown', { bubbles: true })],
    ['a key', new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })],
  ])('leaves a reloaded page as it is when it hydrates inside %s', (_, event) => {
    hydratedInside(event);
    // A restore there would move the page under the person's pointer before the press ends.
    expect(pane().scrollTop).toBe(0);
    expect(stored()['/a']).toBe(0);
  });

  it('still restores a reloaded page hydrating inside a key held since before the reload', () => {
    hydratedInside(new KeyboardEvent('keydown', { key: 'F5', repeat: true, bubbles: true }));
    expect(pane().scrollTop).toBe(300);
  });

  it('still restores a reloaded page moved before hydration by its address fragment', () => {
    sessionStorage.setItem('windmorph-scroll', JSON.stringify({ '/a': 300 }));
    history.replaceState(null, '', '#details');
    loadedBy('reload');
    // The browser took the server's page to the fragment's target, before the restore.
    render(<Pane pageKey="/a" />, { container: serverPage('/a', 120), hydrate: true });
    expect(pane().scrollTop).toBe(300);
  });

  it('takes a position when the person sets off, never from a scroll after the page changed', () => {
    const { rerender } = render(<Pane pageKey="/a" />);
    pane().scrollTop = 300;
    fireEvent.keyDown(document.body, { key: 'Enter' });
    // A router scrolls the element to the new page's top before the page changes.
    pane().scrollTop = 0;
    rerender(<Pane pageKey="/b" />);
    traverse();
    rerender(<Pane pageKey="/a" />);
    expect(pane().scrollTop).toBe(300);
  });

  it('holds a restored position while content arrives, until the person scrolls', () => {
    const { rerender } = render(<Pane pageKey="/a" />);
    pane().scrollTop = 300;
    fireEvent.pointerDown(document.body);
    rerender(<Pane pageKey="/b" />);
    traverse();
    rerender(<Pane pageKey="/a" />);
    // Something moves it (a router, or content not yet tall enough): it goes back.
    pane().scrollTop = 0;
    frame();
    expect(pane().scrollTop).toBe(300);
    // The person scrolls: the hold lets go at once.
    fireEvent.wheel(window);
    pane().scrollTop = 50;
    frame();
    expect(pane().scrollTop).toBe(50);
  });

  it('lets go by itself after the hold', () => {
    const { rerender } = render(<Pane pageKey="/a" />);
    pane().scrollTop = 300;
    fireEvent.pointerDown(document.body);
    rerender(<Pane pageKey="/b" />);
    traverse();
    rerender(<Pane pageKey="/a" />);
    // Still held near the end of its 1.5 seconds, and let go after them.
    vi.advanceTimersByTime(1400);
    pane().scrollTop = 0;
    frame();
    expect(pane().scrollTop).toBe(300);
    vi.advanceTimersByTime(200);
    pane().scrollTop = 0;
    frame();
    expect(pane().scrollTop).toBe(0);
  });

  it('holds for as long as holdFor says', () => {
    restoredA(400);
    vi.advanceTimersByTime(300);
    pane().scrollTop = 0;
    frame();
    expect(pane().scrollTop).toBe(300);
    vi.advanceTimersByTime(200);
    pane().scrollTop = 0;
    frame();
    expect(pane().scrollTop).toBe(0);
  });

  it.each(['wheel', 'touchstart', 'pointerdown', 'keydown'])(
    'lets go of the hold on a %s',
    (type) => {
      restoredA();
      fireEvent(
        window,
        type === 'keydown' ? new KeyboardEvent(type, { key: 'ArrowDown' }) : new Event(type),
      );
      pane().scrollTop = 50;
      frame();
      expect(pane().scrollTop).toBe(50);
    },
  );

  it('keeps holding through a key that repeats, as the back shortcut does when held', () => {
    restoredA();
    fireEvent.keyDown(window, { key: 'ArrowLeft', altKey: true, repeat: true });
    fireEvent.keyDown(window, { key: 'Backspace', repeat: true });
    pane().scrollTop = 0;
    frame();
    expect(pane().scrollTop).toBe(300);
  });

  it('lets go for a scroll key held down since before the hold began', () => {
    restoredA();
    fireEvent.keyDown(window, { key: 'ArrowDown', repeat: true });
    pane().scrollTop = 50;
    frame();
    expect(pane().scrollTop).toBe(50);
  });

  it('does not hold again once the hold has ended, when the same page runs its effect again', () => {
    const rerender = restoredA();
    fireEvent.wheel(window);
    pane().scrollTop = 50;
    // An option changes: the page is the same, and the person has scrolled since.
    rerender(<Pane pageKey="/a" holdFor={1000} />);
    frame();
    expect(pane().scrollTop).toBe(50);
  });

  it('stops holding when it unmounts: no frame left waiting, no listener left on the window', () => {
    sessionStorage.setItem('windmorph-scroll', JSON.stringify({ '/a': 300 }));
    loadedBy('reload');
    const { unmount } = render(<Pane pageKey="/a" />);
    expect(pane().scrollTop).toBe(300);
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    const removed = vi.spyOn(window, 'removeEventListener');
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
      expect(removed).toHaveBeenCalledWith(type, expect.any(Function), true);
    }
  });

  it('restores and holds under Strict Mode, whose effects run twice', () => {
    sessionStorage.setItem('windmorph-scroll', JSON.stringify({ '/a': 300 }));
    loadedBy('reload');
    render(
      <StrictMode>
        <Pane pageKey="/a" />
      </StrictMode>,
    );
    expect(pane().scrollTop).toBe(300);
    pane().scrollTop = 0;
    frame();
    expect(pane().scrollTop).toBe(300);
  });

  it('keeps what it had for a page while its restored position is still being held', () => {
    restoredA();
    // Content still arriving leaves the element short of the position as the person goes back
    // again: the page keeps its 300.
    pane().scrollTop = 0;
    traverse();
    expect(stored()['/a']).toBe(300);
    fireEvent(window, new Event('pagehide'));
    expect(stored()['/a']).toBe(300);
  });

  it('takes nothing as it begins listening on a reloaded page still too short for its position', () => {
    sessionStorage.setItem('windmorph-scroll', JSON.stringify({ '/a': 300 }));
    loadedBy('reload');
    vi.spyOn(Element.prototype, 'scrollTop', 'get').mockReturnValue(0);
    render(<Pane pageKey="/a" />);
    expect(stored()['/a']).toBe(300);
  });

  /**
   * Page `/a`, kept at 300, back through history while still too short to scroll at all: the
   * element stays at 0 however it is moved. Returns the page's content, to let it arrive.
   */
  function shortA() {
    const { rerender } = render(<Pane pageKey="/a" />);
    pane().scrollTop = 300;
    fireEvent.pointerDown(document.body);
    rerender(<Pane pageKey="/b" />);
    const content = { height: 0 };
    let top = 0;
    Object.defineProperty(pane(), 'scrollTop', {
      configurable: true,
      get: () => top,
      set: (value: number) => {
        top = Math.min(value, content.height);
      },
    });
    traverse();
    rerender(<Pane pageKey="/a" />);
    frame();
    expect(pane().scrollTop).toBe(0);
    return content;
  }

  it.each([
    [
      'the back shortcut',
      () => {
        fireEvent.keyDown(document.body, { key: 'Alt' });
        fireEvent.keyDown(document.body, { key: 'ArrowLeft', altKey: true });
        traverse();
      },
    ],
    [
      'a press on a back button',
      () => {
        fireEvent.pointerDown(document.body);
        traverse();
      },
    ],
    [
      'a swipe back',
      () => {
        fireEvent.wheel(window);
        traverse();
      },
    ],
    ['a press on a link', () => fireEvent.pointerDown(document.body)],
    [
      'time running out, then the toolbar',
      () => {
        vi.advanceTimersByTime(1600);
        traverse();
      },
    ],
  ])('keeps what it had for a page still short of its position, left by %s', (_, leave) => {
    const content = shortA();
    leave();
    expect(stored()['/a']).toBe(300);
    // Its content arrives and the person scrolls: that position is theirs.
    content.height = 1000;
    pane().scrollTop = 500;
    fireEvent.pointerDown(document.body);
    expect(stored()['/a']).toBe(500);
    // From then on every position is, the one the page was short at included.
    pane().scrollTop = 0;
    fireEvent.pointerDown(document.body);
    expect(stored()['/a']).toBe(0);
  });

  it('still keeps it when the effect runs again for the page after a short hold', () => {
    const { rerender } = render(<Pane pageKey="/a" />);
    pane().scrollTop = 300;
    fireEvent.pointerDown(document.body);
    rerender(<Pane pageKey="/b" />);
    Object.defineProperty(pane(), 'scrollTop', { configurable: true, get: () => 0, set: () => {} });
    traverse();
    rerender(<Pane pageKey="/a" />);
    vi.advanceTimersByTime(1600);
    // An option changes: the same page, still short, and the person hasn't scrolled.
    rerender(<Pane pageKey="/a" holdFor={1000} />);
    fireEvent.pointerDown(document.body);
    expect(stored()['/a']).toBe(300);
  });

  it('takes the position the person scrolled to with the scroll that ended the hold', () => {
    restoredA();
    // A wheel scrolls the element before its event is heard: the page had reached its 300, so
    // where it is now is the person's doing.
    pane().scrollTop = 900;
    fireEvent.wheel(window);
    fireEvent(window, new Event('pagehide'));
    expect(stored()['/a']).toBe(900);
  });

  it('starts a page first seen through history, with nothing kept for it, at its top', () => {
    const { rerender } = render(<Pane pageKey="/a" />);
    rerender(<Pane pageKey="/b" />);
    pane().scrollTop = 200;
    traverse();
    rerender(<Pane pageKey="/c" />);
    expect(pane().scrollTop).toBe(0);
  });

  it('keeps at most 200 pages, dropping the oldest', () => {
    const { rerender } = render(<Pane pageKey="/0" />);
    for (let page = 0; page < 205; page++) {
      rerender(<Pane pageKey={`/${page}`} />);
      pane().scrollTop = page + 1;
      fireEvent.pointerDown(document.body);
    }
    const kept = stored();
    expect(Object.keys(kept)).toHaveLength(200);
    expect(kept['/4']).toBeUndefined();
    expect(kept['/5']).toBe(6);
    expect(kept['/204']).toBe(205);
  });

  it('moves the element at once with scrollTo, where it has one', () => {
    const scrollTo = vi.fn(function (this: HTMLElement, options: ScrollToOptions) {
      this.scrollTop = options.top ?? 0;
    });
    const prototype = HTMLElement.prototype as { scrollTo?: unknown };
    const original = Object.getOwnPropertyDescriptor(prototype, 'scrollTo');
    Object.defineProperty(prototype, 'scrollTo', { configurable: true, value: scrollTo });
    try {
      restoredA();
      expect(scrollTo).toHaveBeenLastCalledWith({ top: 300, behavior: 'instant' });
    } finally {
      if (original) Object.defineProperty(prototype, 'scrollTo', original);
      else delete prototype.scrollTo;
    }
  });

  it('restores on a reload only the page the document was loaded with', () => {
    sessionStorage.setItem('windmorph-scroll', JSON.stringify({ '/a': 300, '/b': 250 }));
    loadedBy('reload');
    const first = render(<Pane pageKey="/a" />);
    expect(pane().scrollTop).toBe(300);
    first.unmount();
    // A link has been followed since, and the hook mounts again (a frame left and come back
    // to): the page it shows isn't the reloaded one.
    history.pushState(null, '', '/elsewhere');
    render(<Pane pageKey="/b" />);
    expect(pane().scrollTop).toBe(0);
  });

  it('tells the loaded page by its history entry where the Navigation API gives it', () => {
    sessionStorage.setItem('windmorph-scroll', JSON.stringify({ '/a': 300 }));
    loadedBy('reload');
    const entries = { activation: { entry: { key: 'loaded' } }, currentEntry: { key: 'later' } };
    vi.stubGlobal('navigation', Object.assign(navigation, entries));
    const later = render(<Pane pageKey="/a" />);
    expect(pane().scrollTop).toBe(0);
    later.unmount();
    // The hook took that page at its top as it began listening, as a press there would. Storage
    // goes back to 300, so the rest checks the entry alone.
    expect(stored()['/a']).toBe(0);
    sessionStorage.setItem('windmorph-scroll', JSON.stringify({ '/a': 300 }));
    entries.currentEntry.key = 'loaded';
    Object.assign(navigation, entries);
    render(<Pane pageKey="/a" />);
    expect(pane().scrollTop).toBe(300);
  });

  it('restores after a reload from sessionStorage, and leaves a fresh visit alone', () => {
    const first = render(<Pane pageKey="/a" />);
    pane().scrollTop = 300;
    fireEvent(window, new Event('pagehide'));
    first.unmount();

    loadedBy('reload');
    const reloaded = render(<Pane pageKey="/a" />);
    expect(pane().scrollTop).toBe(300);
    reloaded.unmount();

    loadedBy('navigate');
    render(<Pane pageKey="/a" />);
    expect(pane().scrollTop).toBe(0);
  });

  it('treats a traverse within the page (a hash) and a held key as no page change', () => {
    const { rerender } = render(<Pane pageKey="/a" />);
    pane().scrollTop = 300;
    fireEvent.pointerDown(document.body);
    rerender(<Pane pageKey="/b" />);
    pane().scrollTop = 120;
    fireEvent.pointerDown(document.body);
    // Back within the page: the next page change is a new page.
    traverse(true);
    rerender(<Pane pageKey="/a" />);
    expect(pane().scrollTop).toBe(0);

    // A key still held as back begins repeats; it doesn't cancel the restore.
    pane().scrollTop = 40;
    traverse();
    fireEvent.keyDown(document.body, { key: 'ArrowLeft', repeat: true });
    rerender(<Pane pageKey="/b" />);
    expect(pane().scrollTop).toBe(120);
  });

  it('falls back to popstate where the Navigation API is missing', () => {
    vi.stubGlobal('navigation', undefined);
    const { rerender } = render(<Pane pageKey="/a" />);
    pane().scrollTop = 300;
    fireEvent.pointerDown(document.body);
    rerender(<Pane pageKey="/b" />);
    fireEvent.popState(window);
    rerender(<Pane pageKey="/a" />);
    expect(pane().scrollTop).toBe(300);
  });

  it('writes to storage only when the position changed', () => {
    render(<Pane pageKey="/a" />);
    const write = vi.spyOn(Storage.prototype, 'setItem');
    pane().scrollTop = 300;
    fireEvent.keyDown(document.body, { key: 'a' });
    expect(write).toHaveBeenCalledTimes(1);
    // Typing on: nothing moved, so nothing is written.
    fireEvent.keyDown(document.body, { key: 'b' });
    fireEvent.pointerDown(document.body);
    expect(write).toHaveBeenCalledTimes(1);
    pane().scrollTop = 420;
    fireEvent.keyDown(document.body, { key: 'c' });
    expect(write).toHaveBeenCalledTimes(2);
    expect(JSON.parse(sessionStorage.getItem('windmorph-scroll')!)).toEqual({ '/a': 420 });
  });

  it('reads the positions again under another storage key', () => {
    sessionStorage.setItem('other', JSON.stringify({ '/b': 250 }));
    function Keyed({ pageKey, storageKey }: { pageKey: string; storageKey?: string }) {
      const ref = useRef<HTMLElement>(null);
      useScrollRestoration(ref, { pageKey, ...(storageKey && { storageKey }) });
      return <main ref={ref} data-testid="pane" />;
    }
    const { rerender } = render(<Keyed pageKey="/a" />);
    pane().scrollTop = 300;
    fireEvent.pointerDown(document.body);
    traverse();
    rerender(<Keyed pageKey="/b" storageKey="other" />);
    expect(pane().scrollTop).toBe(250);
    // The first key's positions stay under the first key.
    expect(JSON.parse(sessionStorage.getItem('windmorph-scroll')!)).toEqual({ '/a': 300 });
    expect(JSON.parse(sessionStorage.getItem('other')!)).toEqual({ '/b': 250 });
  });

  it('keeps positions in memory when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const { rerender } = render(<Pane pageKey="/a" />);
    pane().scrollTop = 300;
    fireEvent.pointerDown(document.body);
    rerender(<Pane pageKey="/b" />);
    traverse();
    rerender(<Pane pageKey="/a" />);
    expect(pane().scrollTop).toBe(300);
  });

  describe('in a frame that leaves the element out on some pages', () => {
    /** Stays mounted while its pane is left out (a page laid out without it) and comes back. */
    function Frame({ pageKey, withPane = true }: { pageKey: string; withPane?: boolean }) {
      const ref = useRef<HTMLElement>(null);
      useScrollRestoration(ref, { pageKey });
      // Keyed, so the pane that comes back is a new element, as in a frame with two layouts.
      return withPane ? (
        <main key="pane" ref={ref} data-testid="pane" />
      ) : (
        <main key="plain" data-testid="plain" />
      );
    }

    it('restores a page on the way back from a page without the element', () => {
      const { rerender } = render(<Frame pageKey="/a" />);
      pane().scrollTop = 300;
      fireEvent.pointerDown(document.body);
      rerender(<Frame pageKey="/plain" withPane={false} />);
      traverse();
      rerender(<Frame pageKey="/a" />);
      expect(pane().scrollTop).toBe(300);
    });

    it('restores on an element that arrives after the page has changed', () => {
      sessionStorage.setItem('windmorph-scroll', JSON.stringify({ '/a': 300 }));
      loadedBy('reload');
      const { rerender } = render(<Frame pageKey="/a" withPane={false} />);
      rerender(<Frame pageKey="/a" />);
      frame();
      expect(pane().scrollTop).toBe(300);
    });

    it('holds the position on an element that replaces the first on the same page', () => {
      function Rekeyed({ id }: { id: number }) {
        const ref = useRef<HTMLElement>(null);
        useScrollRestoration(ref, { pageKey: '/a' });
        return <main key={id} ref={ref} data-testid="pane" />;
      }
      sessionStorage.setItem('windmorph-scroll', JSON.stringify({ '/a': 300 }));
      loadedBy('reload');
      const { rerender } = render(<Rekeyed id={1} />);
      const first = pane();
      rerender(<Rekeyed id={2} />);
      expect(pane()).not.toBe(first);
      frame();
      expect(pane().scrollTop).toBe(300);
      // The element that left is no longer written.
      first.scrollTop = 0;
      frame();
      expect(first.scrollTop).toBe(0);
    });

    it('keeps what it had for a page whose element arrives only after the hold', () => {
      sessionStorage.setItem('windmorph-scroll', JSON.stringify({ '/a': 300 }));
      loadedBy('reload');
      const { rerender } = render(<Frame pageKey="/a" withPane={false} />);
      vi.advanceTimersByTime(1600);
      // Too late to be restored: it is at its top, and that isn't the person's doing.
      rerender(<Frame pageKey="/a" />);
      fireEvent.pointerDown(document.body);
      expect(stored()['/a']).toBe(300);
      pane().scrollTop = 80;
      fireEvent.pointerDown(document.body);
      expect(stored()['/a']).toBe(80);
    });

    it('starts a page followed to from a page without the element at its top', () => {
      sessionStorage.setItem('windmorph-scroll', JSON.stringify({ '/a': 300 }));
      // The visit begins with a reload of the page without the element: the reload restores
      // that page, not the one a link leads to next.
      loadedBy('reload');
      const { rerender } = render(<Frame pageKey="/plain" withPane={false} />);
      fireEvent.pointerDown(document.body);
      rerender(<Frame pageKey="/a" />);
      expect(pane().scrollTop).toBe(0);
    });
  });
});

describe('useScrollRestoration with Back closing overlays', () => {
  beforeEach(() => {
    resetCloseOnBackForTests();
    history.pushState(null, '');
  });
  afterEach(() => resetCloseOnBackForTests());

  /** Page `/a` at 300, then `/b` at 120 with its overlay open or closed. */
  function onB(open: boolean) {
    const { rerender } = render(<PaneWithOverlay pageKey="/a" open={false} />);
    pane().scrollTop = 300;
    fireEvent.pointerDown(document.body);
    rerender(<PaneWithOverlay pageKey="/b" open={false} />);
    pane().scrollTop = 120;
    fireEvent.pointerDown(document.body);
    rerender(<PaneWithOverlay pageKey="/b" open={open} />);
    return rerender;
  }

  it('passes over the navigate of a Back that leaves an overlay entry', () => {
    const rerender = onB(true);
    traverse();
    // Not a traversal: the next page change starts at the top.
    rerender(<PaneWithOverlay pageKey="/a" open={false} />);
    expect(pane().scrollTop).toBe(0);
  });

  it('passes over the popstate of a Back that leaves an overlay entry', () => {
    vi.stubGlobal('navigation', undefined);
    const rerender = onB(true);
    fireEvent.popState(window);
    rerender(<PaneWithOverlay pageKey="/a" open={false} />);
    expect(pane().scrollTop).toBe(0);
  });

  it('restores the page a dialog left by "Save and go" when Back returns to it', () => {
    // No Navigation API: the popstate's step is read from the mark last seen.
    vi.stubGlobal('navigation', undefined);
    const { rerender } = render(<PaneWithOverlay pageKey="/a" open={false} />);
    pane().scrollTop = 300;
    fireEvent.pointerDown(document.body);
    rerender(<PaneWithOverlay pageKey="/a" open />);
    // "Save": the dialog closes by its own button, and its entry stays, spent.
    rerender(<PaneWithOverlay pageKey="/a" open={false} />);
    const spent = history.state as unknown;
    // "Go": the router pushes the next page, an entry with no mark.
    history.pushState(null, '', '/next');
    rerender(<PaneWithOverlay pageKey="/b" open={false} />);
    expect(pane().scrollTop).toBe(0);
    // Back returns to the dialog's spent entry: a step to another page, restored.
    history.replaceState(spent, '', address);
    fireEvent.popState(window, { state: spent });
    rerender(<PaneWithOverlay pageKey="/a" open={false} />);
    expect(pane().scrollTop).toBe(300);
  });

  it('restores a real page change with an overlay mounted and closed', () => {
    const rerender = onB(false);
    traverse();
    rerender(<PaneWithOverlay pageKey="/a" open={false} />);
    expect(pane().scrollTop).toBe(300);
  });
});
