import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { Activity, StrictMode, useState, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { keptPlacesForTests, resetCloseOnBackForTests, useCloseOnBack } from './close-on-back';
import { isOverlayStep } from './overlay-mark';
import { closeOnBackEnabled, type ClosedBy } from './closed-by';

/** A router that listened to `popstate` before the module loaded, so it hears each step first. */
const router = vi.hoisted(() => {
  const early: { answer?: () => void } = {};
  window.addEventListener(
    'popstate',
    (event) => {
      const { answer } = early;
      if (!answer) return;
      early.answer = undefined;
      // A browser runs the microtasks between two listeners, where jsdom runs them after the last.
      event.stopImmediatePropagation();
      answer();
      setTimeout(() =>
        window.dispatchEvent(new PopStateEvent('popstate', { state: history.state as unknown })),
      );
    },
    true,
  );
  return early;
});

function Surface({
  open,
  onClose,
  enabled,
  modal,
  closedBy,
}: {
  open: boolean;
  onClose: () => void;
  enabled?: boolean;
  modal?: boolean;
  closedBy?: ClosedBy;
}) {
  useCloseOnBack({ open, onClose, enabled, modal, closedBy });
  return null;
}

/** A surface that closes itself, or asks first and stays open. */
function Controlled({ askFirst = false, onBack }: { askFirst?: boolean; onBack?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>open</button>
      <button onClick={() => setOpen(false)}>close</button>
      <span data-testid="state">{open ? 'open' : 'closed'}</span>
      <Surface
        open={open}
        onClose={() => {
          onBack?.();
          if (!askFirst) setOpen(false);
        }}
      />
    </>
  );
}

/** A dialog that asks before closing, its question rendered inside it. */
function Composer() {
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>open</button>
      <button
        onClick={() => {
          setAsking(false);
          setOpen(false);
        }}
      >
        discard
      </button>
      <span data-testid="state">{(open ? 'open' : 'closed') + (asking ? ' asking' : '')}</span>
      <Nest open={open} onClose={() => setAsking(true)}>
        <Nest open={asking} onClose={() => setAsking(false)} />
      </Nest>
    </>
  );
}

function Nest({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children?: ReactNode;
}) {
  useCloseOnBack({ open, onClose });
  return <>{children}</>;
}

const back = async () => {
  const popped = new Promise((resolve) =>
    window.addEventListener('popstate', resolve, { once: true }),
  );
  history.back();
  await act(async () => {
    await popped;
  });
};
const length = () => history.length;
/** Lets the module's own step off a closed surface's entry land (jsdom traverses in a task). */
const settled = () => act(() => new Promise((resolve) => setTimeout(resolve, 20)));
const mark = () => (history.state as Record<string, unknown> | null)?.__windmorphOverlay;

describe('useCloseOnBack', () => {
  beforeEach(() => {
    resetCloseOnBackForTests();
    // A fresh entry drops any forward entries an earlier test left, so lengths compare.
    history.pushState({ page: 'home' }, '');
  });
  afterEach(async () => {
    // A surface open at the end closes as it unmounts: its step lands before the next test.
    cleanup();
    await settled();
    resetCloseOnBackForTests();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("adds one entry while open, keeping the address and the router's state", () => {
    const before = length();
    const url = location.href;
    const { rerender } = render(<Surface open={false} onClose={() => {}} />);
    expect(length()).toBe(before);
    rerender(<Surface open onClose={() => {}} />);
    expect(length()).toBe(before + 1);
    expect(location.href).toBe(url);
    expect((history.state as { page: string }).page).toBe('home');
    expect(mark()).toMatchObject({ open: [expect.any(String)] });
  });

  it('Back closes the surface', async () => {
    const { getByText, getByTestId } = render(<Controlled />);
    act(() => getByText('open').click());
    expect(getByTestId('state').textContent).toBe('open');
    await back();
    expect(getByTestId('state').textContent).toBe('closed');
  });

  it('closing another way never steps through history, and marks the entry spent', async () => {
    const go = vi.spyOn(history, 'back');
    const { getByText } = render(<Controlled />);
    act(() => getByText('open').click());
    act(() => getByText('close').click());
    await settled();
    expect(go).not.toHaveBeenCalled();
    expect(mark()).toMatchObject({ spent: true });
  });

  it('of two surfaces, one closed and opened again over the other closes first, one Back each', async () => {
    const closed: string[] = [];
    const page = (first: boolean, second: boolean) => (
      <>
        <Surface open={first} onClose={() => closed.push('first')} />
        <Surface open={second} onClose={() => closed.push('second')} />
      </>
    );
    const { rerender } = render(page(true, false));
    rerender(page(true, true));
    rerender(page(false, true));
    rerender(page(true, true));
    history.back();
    await waitFor(() => expect(closed).toEqual(['first']));
    rerender(page(false, true));
    await settled();
    history.back();
    await waitFor(() => expect(closed).toEqual(['first', 'second']));
    await settled();
    expect(closed).toEqual(['first', 'second']);
  });

  it('without the Navigation API, one opened again over another, that refuses a Back, never takes up its older entry', async () => {
    const closed: string[] = [];
    const page = (first: boolean, second: boolean) => (
      <>
        <Surface open={first} onClose={() => closed.push('first')} />
        <Surface open={second} onClose={() => closed.push('second')} />
      </>
    );
    vi.stubGlobal(
      'navigator',
      Object.create(navigator, {
        userActivation: { value: { hasBeenActive: true, isActive: true } },
      }),
    );
    const { rerender } = render(page(true, false));
    fireEvent.keyDown(window, { key: 'a' });
    rerender(page(true, true));
    rerender(page(false, true));
    rerender(page(true, true));
    const entries = length();
    // The first asks before closing, and stays open: its entry comes back at the next press.
    await back();
    expect(closed).toEqual(['first']);
    fireEvent.keyDown(window, { key: 'a' });
    expect(length()).toBe(entries);
    await back();
    expect(closed).toEqual(['first', 'first']);
  });

  it('a surface closed under another, then a link: one Back closes the one opened last alone', async () => {
    const closed: string[] = [];
    const names = ['a', 'b', 'c', 'd'];
    const page = (open: string) =>
      names.map((name) => (
        <Surface key={name} open={open.includes(name)} onClose={() => closed.push(name)} />
      ));
    const { rerender } = render(page('a'));
    rerender(page('ab'));
    rerender(page('b'));
    history.pushState({}, '', '?next');
    rerender(page('bc'));
    rerender(page('bcd'));
    history.back();
    await waitFor(() => expect(closed).toEqual(['d']));
    rerender(page('bc'));
    await settled();
    history.back();
    await waitFor(() => expect(closed).toEqual(['d', 'c']));
    rerender(page('b'));
    await settled();
    history.back();
    await settled();
    expect(closed).toEqual(['d', 'c']);
  });

  it('a page that comes back to its open surfaces takes up their entries with no press', async () => {
    const closed: string[] = [];
    const page = (open: boolean, inner = open) => (
      <>
        <Surface open={open} onClose={() => closed.push('outer')} />
        <Surface open={inner} onClose={() => closed.push('inner')} />
      </>
    );
    vi.stubGlobal(
      'navigator',
      Object.create(navigator, {
        userActivation: { value: { hasBeenActive: true, isActive: true } },
      }),
    );
    fireEvent.keyDown(window, { key: 'a' });
    const { rerender } = render(page(true, false));
    rerender(page(true));
    const open = mark();
    const entries = length();
    history.pushState({}, '', '?map');
    rerender(page(false));
    await back();
    rerender(page(true));
    expect(mark()).toEqual(open);
    expect(length()).toBe(entries + 1);
    await back();
    expect(closed).toEqual(['inner']);
    rerender(page(true, false));
    await back();
    expect(closed).toEqual(['inner', 'outer']);
  });

  it.each([['tab-2'], [5], [['a', 'b']]])(
    "the app's own state stays whole when it is no plain object: %j",
    async (state) => {
      history.replaceState(state, '');
      const heard = vi.fn((event: Event) => (event as PopStateEvent).state as unknown);
      window.addEventListener('popstate', heard);
      const { getByText, getByTestId } = render(<Controlled />);
      act(() => getByText('open').click());
      expect(mark()).toMatchObject({ open: [expect.any(String)] });
      await back();
      expect(getByTestId('state').textContent).toBe('closed');
      expect(history.state).toEqual(state);
      expect(heard).toHaveLastReturnedWith(state);
      window.removeEventListener('popstate', heard);
      // Closed by its button after a replace of the app's: its state goes to the page's own entry.
      act(() => getByText('open').click());
      act(() => {
        history.replaceState(state, '', '?moved');
        getByText('close').click();
      });
      // Without the Navigation API the entry stays, spent; the next dialog takes it over.
      act(() => getByText('open').click());
      await back();
      expect(getByTestId('state').textContent).toBe('closed');
      expect(history.state).toEqual(state);
    },
  );

  it("a fragment link inside a dialog keeps the app's own state, no plain object", async () => {
    history.replaceState('tab-2', '');
    const { getByText, getByTestId } = render(<Controlled />);
    act(() => getByText('open').click());
    const popped = new Promise((resolve) =>
      window.addEventListener('popstate', resolve, { once: true }),
    );
    location.hash = 'details';
    await act(async () => {
      await popped;
    });
    expect(getByTestId('state').textContent).toBe('open');
    expect(mark()).toMatchObject({ open: [expect.any(String)] });
    expect(Object.values(history.state as object)).toContain('tab-2');
    await back();
    expect(getByTestId('state').textContent).toBe('open');
    await back();
    expect(getByTestId('state').textContent).toBe('closed');
    expect(history.state).toBe('tab-2');
  });

  it('forgets a surface that leaves the page, not one hidden with its page', () => {
    const page = (mode: 'visible' | 'hidden') => (
      <Activity mode={mode}>
        <Surface open onClose={() => {}} />
      </Activity>
    );
    const { rerender, unmount } = render(page('visible'));
    expect(keptPlacesForTests()).toBe(1);
    rerender(page('hidden'));
    expect(keptPlacesForTests()).toBe(1);
    unmount();
    expect(keptPlacesForTests()).toBe(0);
  });

  it('a Back leaving a spent entry goes one step further', async () => {
    const { getByText } = render(<Controlled />);
    act(() => getByText('open').click());
    act(() => getByText('close').click());
    const go = vi.spyOn(history, 'back');
    await back();
    await waitFor(() => expect(go).toHaveBeenCalledTimes(2));
  });

  it("after a close, Back from the page's own new entry returns to the page, and the next leaves it", async () => {
    const { getByText } = render(<Controlled />);
    act(() => getByText('open').click());
    act(() => getByText('close').click());
    history.pushState({ page: 'next item' }, '');
    const go = vi.spyOn(history, 'back');
    await back();
    expect((history.state as { page: string }).page).toBe('home');
    await back();
    await waitFor(() => expect(go).toHaveBeenCalledTimes(3));
  });

  it('a Back leaving a dead entry (from before a reload) goes one step further', async () => {
    history.replaceState({ page: 'home', __windmorphOverlay: { base: 'old', open: [] } }, '');
    history.pushState({ page: 'home', __windmorphOverlay: { base: 'old', open: ['gone'] } }, '');
    render(<Surface open={false} onClose={() => {}} />);
    const go = vi.spyOn(history, 'back');
    await back();
    await waitFor(() => expect(go).toHaveBeenCalledTimes(2));
  });

  it('closing and opening again reuses the spent entry', () => {
    const before = length();
    const { getByText } = render(<Controlled />);
    act(() => getByText('open').click());
    act(() => getByText('close').click());
    act(() => getByText('open').click());
    expect(length()).toBe(before + 1);
    expect(mark()).not.toMatchObject({ spent: true });
  });

  it('one surface closing as another opens hands its entry over, with no step', async () => {
    const go = vi.spyOn(history, 'back');
    const before = length();
    const { rerender } = render(
      <>
        <Surface open onClose={() => {}} />
        <Surface open={false} onClose={() => {}} />
      </>,
    );
    const first = (mark() as { open: string[] }).open[0];
    rerender(
      <>
        <Surface open={false} onClose={() => {}} />
        <Surface open onClose={() => {}} />
      </>,
    );
    await settled();
    expect(go).not.toHaveBeenCalled();
    expect(length()).toBe(before + 1);
    expect((mark() as { open: string[] }).open[0]).not.toBe(first);
  });

  it("the page's replace of the entry while open is carried onto the page's own entry", async () => {
    const go = vi.spyOn(history, 'back');
    const router = vi.fn();
    const { getByText } = render(<Controlled />);
    act(() => getByText('open').click());
    // A router's replace that keeps the state, ours with it, at a new address.
    history.replaceState({ ...history.state, tree: 'moved' }, '', '?item=2');
    window.addEventListener('popstate', router);
    act(() => getByText('close').click());
    await settled();
    expect(go).toHaveBeenCalledTimes(1);
    expect(location.search).toBe('?item=2');
    expect(mark()).toEqual({ base: expect.any(String), open: [] });
    expect((history.state as { tree: string }).tree).toBe('moved');
    // The router, whose listener came after the module's, hears only where the page is now.
    expect(router).toHaveBeenCalledTimes(1);
    expect((router.mock.calls[0]![0] as PopStateEvent).state).toMatchObject({ tree: 'moved' });
    window.removeEventListener('popstate', router);
    history.replaceState(history.state, '', location.pathname);
  });

  it('a step the page cancels leaves the entry, and one Back steps over it', async () => {
    const traverseTo = vi.fn(() => {
      const aborted = Promise.reject(new DOMException('Cancelled', 'AbortError'));
      return { committed: aborted, finished: aborted };
    });
    const entries = [
      { index: 0, key: 'page', sameDocument: true },
      { index: 1, key: 'dialog', sameDocument: true },
    ];
    const before = length();
    vi.stubGlobal('navigation', {
      get currentEntry() {
        return entries[length() > before ? 1 : 0];
      },
      entries: () => entries,
      traverseTo,
      addEventListener: () => {},
      removeEventListener: () => {},
    });
    const { getByText } = render(<Controlled />);
    act(() => getByText('open').click());
    history.replaceState(history.state, '', '?item=2');
    act(() => getByText('close').click());
    await settled();
    expect(traverseTo).toHaveBeenCalledWith('page');
    expect(location.search).toBe('?item=2');
    const go = vi.spyOn(history, 'back');
    await back();
    await waitFor(() => expect(go).toHaveBeenCalledTimes(2));
    history.replaceState(history.state, '', location.pathname);
  });

  it('under StrictMode, closing marks the entry spent and never steps', async () => {
    const go = vi.spyOn(history, 'back');
    const { getByText } = render(
      <StrictMode>
        <Controlled />
      </StrictMode>,
    );
    act(() => getByText('open').click());
    act(() => getByText('close').click());
    await settled();
    expect(go).not.toHaveBeenCalled();
    expect(mark()).toMatchObject({ spent: true });
  });

  describe('with the Navigation API', () => {
    /** A Navigation API over jsdom's history: entry keys that stay through a replace. */
    /**
     * A Navigation API over jsdom's history: entry keys that stay through a replace. With
     * `waits`, a `traverseTo` waits for the test: `begin()` fires its `navigate` event, `take()`
     * moves the page, `commit()` and `cancel()` settle its promise, in any order, so a write, a person's step or a late
     * rejection can come between them. With `defers`, the app puts each push and replace off
     * (`precommitHandler`), until `land()`; `refuse(true)` has it refuse each at once
     * (`preventDefault()`); with `silent`, a step says nothing of the push it cancels.
     */
    function fakeNavigation({ waits = false, defers = false, silent = false } = {}) {
      let keys = ['start'];
      let index = 0;
      let next = 0;
      const listeners = new Map<string, Set<(event: Event) => void>>();
      const fire = (type: string, init: object) => {
        const event = Object.assign(new Event(type, { cancelable: true }), init);
        for (const listener of [...(listeners.get(type) ?? [])]) listener(event);
        return event;
      };
      const tell = (navigationType: string) => fire('currententrychange', { navigationType });
      const push = history.pushState.bind(history);
      const replace = history.replaceState.bind(history);
      const go = history.go.bind(history);
      let land: (() => void) | undefined;
      let refuses = false;
      // The app answers a reload itself (`intercept({ handler })`), its handler still running.
      let reloading = false;
      // Each write gives the entry a new id, as each push gives it a new key.
      let id = 0;
      // Any other navigation takes the place of a push not landed yet, as in a browser.
      const cancel = () => {
        if (!land) return;
        land = undefined;
        fire('navigateerror', {});
      };
      const navigate = (commit: () => void) => {
        cancel();
        if (refuses) {
          fire('navigateerror', {});
          return;
        }
        land = () => {
          land = undefined;
          commit();
        };
        if (!defers) land();
      };
      vi.spyOn(history, 'pushState').mockImplementation((state, unused, url) => {
        navigate(() => {
          push(state, unused, url);
          keys = [...keys.slice(0, index + 1), `entry-${(next += 1)}`];
          index += 1;
          tell('push');
        });
      });
      vi.spyOn(history, 'replaceState').mockImplementation((state, unused, url) => {
        navigate(() => {
          replace(state, unused, url);
          id += 1;
          tell('replace');
        });
      });
      vi.spyOn(history, 'back').mockImplementation(() => {
        index -= 1;
        tell('traverse');
        go(-1);
      });
      // Moves the page by a number of entries, and waits for the browser's `popstate`.
      const travel = async (delta: number) => {
        const before = history.state as unknown;
        overtake();
        fire('navigate', { navigationType: 'traverse', destination: { key: keys[index + delta] } });
        index += delta;
        tell('traverse');
        go(delta);
        await waitFor(() => expect(history.state).not.toBe(before));
      };
      // A step takes the place of a push not landed yet too.
      const overtake = () => {
        if (silent) land = undefined;
        else cancel();
      };
      const steps: {
        key: string;
        begin: () => void;
        take: () => Promise<void>;
        commit: () => void;
        cancel: () => void;
      }[] = [];
      const traverseTo = vi.fn((key: string) => {
        if (!waits) {
          overtake();
          const to = keys.indexOf(key);
          const delta = to - index;
          index = to;
          tell('traverse');
          go(delta);
          return { committed: Promise.resolve(), finished: Promise.resolve() };
        }
        let commit = () => {};
        let cancel = () => {};
        const committed = new Promise<void>((resolve, reject) => {
          commit = resolve;
          cancel = () => reject(new DOMException('Cancelled', 'AbortError'));
        });
        steps.push({
          key,
          begin: () => fire('navigate', { navigationType: 'traverse', destination: { key } }),
          take: () => travel(keys.indexOf(key) - index),
          commit,
          cancel,
        });
        return { committed, finished: committed };
      });
      vi.stubGlobal('navigation', {
        get currentEntry() {
          return { index, key: keys[index]!, id: `${keys[index]!}-${id}`, sameDocument: true };
        },
        get transition() {
          const from = { id: `${keys[index]!}-${id}` };
          if (land) return { navigationType: 'push', from };
          return reloading ? { navigationType: 'reload', from } : null;
        },
        entries: () => keys.map((key, at) => ({ index: at, key, sameDocument: true })),
        traverseTo,
        addEventListener: (
          type: string,
          listener: (event: Event) => void,
          options?: { once?: boolean },
        ) => {
          const own = (listeners.get(type) ?? new Set()).add(listener);
          listeners.set(type, own);
          // Taken off by the next event of its type, after it has heard it.
          if (options?.once) own.add(() => own.delete(listener));
        },
        removeEventListener: (type: string, listener: (event: Event) => void) =>
          listeners.get(type)?.delete(listener),
      });
      // The page asks for another document in place of the entry it's on.
      const leave = (url: string, sameDocument = false) =>
        fire('navigate', { navigationType: 'replace', destination: { url, sameDocument } });
      const listen = (type: string, listener: (event: Event) => void) =>
        listeners.set(type, (listeners.get(type) ?? new Set()).add(listener));
      // The browser drops the oldest entries of a long history.
      const drop = (count: number) => {
        keys = keys.slice(count);
        index -= count;
      };
      return {
        traverseTo,
        index: () => index,
        steps,
        travel,
        leave,
        listen,
        drop,
        land: () => land?.(),
        cancel,
        reload: (on: boolean) => {
          reloading = on;
        },
        refuse: (on: boolean) => {
          refuses = on;
        },
      };
    }

    afterEach(() => {
      history.replaceState(history.state, '', location.pathname);
    });

    it("a replace from the dialog's action, a null state at another address, reaches the page's entry", async () => {
      const { traverseTo, index } = fakeNavigation();
      const router = vi.fn();
      window.addEventListener('popstate', router);
      const { getByText } = render(<Controlled />);
      act(() => getByText('open').click());
      expect(index()).toBe(1);
      // The action replaces the address as the dialog closes (a record deleted, then the list).
      act(() => {
        history.replaceState(null, '', '?list');
        getByText('close').click();
      });
      await settled();
      expect(traverseTo).toHaveBeenCalledWith('start');
      expect(index()).toBe(0);
      expect(location.search).toBe('?list');
      expect(mark()).toEqual({ base: expect.any(String), open: [] });
      // The router hears where the page is now.
      expect(router).toHaveBeenCalledTimes(1);
      window.removeEventListener('popstate', router);
    });

    it("a surface open over the page's links stays open on a Back between them, and on Forward", async () => {
      const { travel } = fakeNavigation();
      history.replaceState({ page: 'home' }, '');
      const { getByText, getByTestId } = render(<Controlled />);
      act(() => getByText('open').click());
      history.pushState({ page: 2 }, '', '?2');
      history.pushState({ page: 3 }, '', '?3');
      const state = () => getByTestId('state').textContent;
      await act(() => travel(-1));
      expect(state()).toBe('open');
      await act(() => travel(-1));
      await act(() => travel(1));
      expect(state()).toBe('open');
      await act(() => travel(-1));
      await act(() => travel(-1));
      expect(state()).toBe('closed');
    });

    it('scroll restoration passes over the step, though the router dropped the mark', async () => {
      const { traverseTo } = fakeNavigation();
      const seen: boolean[] = [];
      const take = traverseTo.getMockImplementation()!;
      traverseTo.mockImplementation((key: string) => {
        seen.push(isOverlayStep('navigate'));
        return take(key);
      });
      const { getByText } = render(<Controlled />);
      act(() => getByText('open').click());
      act(() => {
        history.replaceState(null, '', '?list');
        getByText('close').click();
      });
      await settled();
      expect(seen).toEqual([true]);
      expect(isOverlayStep('navigate')).toBe(false);
    });

    it('an address replaced in an earlier press, then a close: the entry stays, spent', async () => {
      const { traverseTo } = fakeNavigation();
      const { getByText } = render(<Controlled />);
      act(() => getByText('open').click());
      // A draft kept in the address while the dialog stays open.
      history.replaceState(null, '', '?draft=1');
      // The next press closes it, and may start a navigation a step back would cancel.
      fireEvent.pointerDown(getByText('close'));
      act(() => getByText('close').click());
      await settled();
      expect(traverseTo).not.toHaveBeenCalled();
      expect(location.search).toBe('?draft=1');
      expect(mark()).toMatchObject({ spent: true });
    });

    it('then Back onto the entry it was opened on, its state rewritten by a router, steps on', async () => {
      fakeNavigation();
      const { getByText } = render(<Controlled />);
      act(() => getByText('open').click());
      history.replaceState(null, '', '?draft=1');
      fireEvent.pointerDown(getByText('close'));
      act(() => getByText('close').click());
      await settled();
      // A router that rewrites the state of the entry a Back lands on, without the mark.
      const rewrite = () => history.replaceState({ router: true }, '');
      window.addEventListener('popstate', rewrite, true);
      const go = vi.mocked(history.back);
      go.mockClear();
      await back();
      window.removeEventListener('popstate', rewrite, true);
      // The Back, then the step on past the page's own entry, whose address the draft replaced.
      await waitFor(() => expect(go).toHaveBeenCalledTimes(2));
    });

    it('closed, then opened again over a push of the page: a replace while open takes nothing away', async () => {
      const { traverseTo } = fakeNavigation();
      const { getByText, getByTestId } = render(<Controlled />);
      act(() => getByText('open').click());
      act(() => getByText('close').click());
      await settled();
      history.pushState(null, '', '?item=2');
      act(() => getByText('open').click());
      history.replaceState(null, '', '?item=2&draft=1');
      await settled();
      expect(traverseTo).not.toHaveBeenCalled();
      expect(getByTestId('state').textContent).toBe('open');
    });

    it("a write at another address answering a Back onto a closed dialog's entry takes nothing away", async () => {
      const { traverseTo } = fakeNavigation();
      const { getByText } = render(<Controlled />);
      act(() => getByText('open').click());
      act(() => getByText('close').click());
      await settled();
      history.pushState({ page: 'next' }, '', '?next');
      await back();
      // The router shows the page again and writes its own address for it.
      history.replaceState({ page: 'home', restored: true }, '', '?restored');
      await settled();
      expect(traverseTo).not.toHaveBeenCalled();
    });

    it('a dialog opened over one whose address the page replaced without the mark: Back closes the top one only', async () => {
      fakeNavigation();
      function Pair() {
        const [outer, setOuter] = useState(true);
        const [inner, setInner] = useState(false);
        return (
          <>
            <button onClick={() => setInner(true)}>inner</button>
            <span data-testid="state">{`${outer ? 'outer' : ''} ${inner ? 'inner' : ''}`}</span>
            <Nest open={outer} onClose={() => setOuter(false)} />
            <Nest open={inner} onClose={() => setInner(false)} />
          </>
        );
      }
      const { getByText, getByTestId } = render(<Pair />);
      // A router's replace while the outer surface is open: another address, a state of its own.
      history.replaceState({ router: 'draft' }, '', '?draft=1');
      fireEvent.pointerDown(getByText('inner'));
      expect(isOverlayStep('popstate')).toBe(true);
      act(() => getByText('inner').click());
      await back();
      expect(getByTestId('state').textContent).toBe('outer ');
      await back();
      expect(getByTestId('state').textContent).toBe(' ');
    });

    it("a dialog opened over the page's push from inside another closes alone on Back", async () => {
      fakeNavigation();
      const { getByText, getByTestId } = render(<OverPair />);
      history.pushState({ router: 'tab' }, '', '?tab=2');
      fireEvent.pointerDown(getByText('inner'));
      act(() => getByText('inner').click());
      await back();
      expect(getByTestId('state').textContent).toBe('outer ');
    });

    it('an entry the app puts off before it commits is the dialog’s once it lands', async () => {
      const { travel, land, index } = fakeNavigation({ defers: true });
      const { getByText, getByTestId } = render(<Controlled />);
      act(() => getByText('open').click());
      expect(index()).toBe(0);
      land();
      expect(index()).toBe(1);
      // A Back between two pages of the app's, under the open dialog, closes nothing.
      history.pushState({ page: 2 }, '', '?2');
      land();
      history.pushState({ page: 3 }, '', '?3');
      land();
      await act(() => travel(-1));
      await act(() => travel(-1));
      expect(getByTestId('state').textContent).toBe('open');
      await act(() => travel(-1));
      expect(getByTestId('state').textContent).toBe('closed');
      expect(index()).toBe(0);
    });

    describe('with navigations the app puts off or refuses', () => {
      beforeEach(() => {
        vi.stubGlobal(
          'navigator',
          Object.create(navigator, {
            userActivation: { value: { hasBeenActive: true, isActive: true } },
          }),
        );
      });
      // The address goes back at once, not put off.
      afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
      });
      const pair = (first: boolean, second: boolean, closed: string[] = []) => (
        <>
          <Surface open={first} onClose={() => closed.push('first')} />
          <Surface open={second} onClose={() => closed.push('second')} />
        </>
      );
      /** Lands each push, and those the module asks for as one lands. */
      const landed = async (land: () => void) => {
        for (let i = 0; i < 6; i += 1) {
          land();
          await act(async () => {});
        }
      };

      it('one closed before its entry lands leaves none, and the next adds its own', async () => {
        const { travel, land, index } = fakeNavigation({ defers: true });
        const closed: string[] = [];
        const { rerender } = render(pair(true, false, closed));
        rerender(pair(false, false, closed));
        await landed(land);
        expect(index()).toBe(0);
        expect(mark()).toEqual({ base: expect.any(String), open: [] });
        rerender(pair(false, true, closed));
        await landed(land);
        expect(index()).toBe(1);
        await act(() => travel(-1));
        expect(closed).toEqual(['second']);
      });

      it('two opened at once each have an entry: one Back closes the top one', async () => {
        const { travel, land, index } = fakeNavigation({ defers: true });
        const closed: string[] = [];
        const { rerender } = render(pair(true, true, closed));
        await landed(land);
        expect(index()).toBe(2);
        await act(() => travel(-1));
        expect(closed).toEqual(['second']);
        rerender(pair(true, false, closed));
        await act(() => travel(-1));
        expect(closed).toEqual(['second', 'first']);
      });

      it('one that closes under one whose entry has not landed leaves that entry to land', async () => {
        const { travel, land, index } = fakeNavigation({ defers: true });
        const closed: string[] = [];
        const { rerender } = render(pair(true, false, closed));
        await landed(land);
        rerender(pair(true, true, closed));
        rerender(pair(false, true, closed));
        await landed(land);
        expect(index()).toBe(2);
        await act(() => travel(-1));
        expect(closed).toEqual(['second']);
      });

      it("a push the app's own navigation cancels is made again at the next press, with those waiting", async () => {
        const { travel, land, index, cancel } = fakeNavigation({ defers: true });
        const closed: string[] = [];
        render(pair(true, true, closed));
        cancel();
        await landed(land);
        expect(index()).toBe(0);
        fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
        await landed(land);
        expect(index()).toBe(2);
        await act(() => travel(-1));
        expect(closed).toEqual(['second']);
      });

      it('one refused at once is made again at the next press, with those opened since', async () => {
        const { travel, index, refuse } = fakeNavigation();
        const closed: string[] = [];
        refuse(true);
        const { rerender } = render(pair(true, false, closed));
        expect(index()).toBe(0);
        refuse(false);
        rerender(pair(true, true, closed));
        fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
        expect(index()).toBe(2);
        await act(() => travel(-1));
        expect(closed).toEqual(['second']);
      });

      it('one refused, then closed, adds nothing later and holds back no other', async () => {
        const { travel, index, refuse } = fakeNavigation();
        const closed: string[] = [];
        history.pushState({ page: 2 }, '', '?2');
        refuse(true);
        const { rerender } = render(pair(true, false, closed));
        refuse(false);
        await act(() => travel(-1));
        rerender(pair(false, false, closed));
        history.pushState({ page: 3 }, '', '?3');
        fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
        expect(index()).toBe(1);
        rerender(pair(false, true, closed));
        expect(index()).toBe(2);
        await act(() => travel(-1));
        expect(closed).toEqual(['second']);
      });

      it('one a step cancels, with no word from the browser, holds back no other', async () => {
        const { travel, land, index } = fakeNavigation({ defers: true, silent: true });
        const closed: string[] = [];
        history.pushState({ page: 2 }, '', '?2');
        land();
        const { rerender } = render(pair(true, false, closed));
        await act(() => travel(-1));
        rerender(pair(false, false, closed));
        rerender(pair(false, true, closed));
        fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
        await landed(land);
        expect(index()).toBe(1);
        expect(mark()).toMatchObject({ open: [expect.any(String)] });
      });

      it.each(['puts off', 'refuses'])(
        'two opened at once over the entry of one that closed close one Back at a time, where the app %s the writes',
        async (how) => {
          const { travel, land, index, refuse } = fakeNavigation({ defers: how === 'puts off' });
          const closed: string[] = [];
          const page = (open: string) =>
            ['old', 'first', 'second'].map((name) => (
              <Surface key={name} open={open.includes(name)} onClose={() => closed.push(name)} />
            ));
          const { rerender } = render(page('old'));
          await landed(land);
          rerender(page(''));
          await landed(land);
          expect(mark()).toMatchObject({ spent: true });
          refuse(how === 'refuses');
          rerender(page('first second'));
          refuse(false);
          fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
          await landed(land);
          expect(index()).toBe(2);
          await act(() => travel(-1));
          expect(closed).toEqual(['second']);
          rerender(page('first'));
          await act(() => travel(-1));
          expect(closed).toEqual(['second', 'first']);
          expect(index()).toBe(0);
        },
      );

      it('one opened again before its entry is marked spent keeps it from one opened over it', async () => {
        const { travel, land, index } = fakeNavigation({ defers: true });
        const closed: string[] = [];
        const { rerender } = render(pair(true, false, closed));
        await landed(land);
        rerender(pair(false, false, closed));
        rerender(pair(true, false, closed));
        await landed(land);
        rerender(pair(true, true, closed));
        await landed(land);
        expect(index()).toBe(2);
        await act(() => travel(-1));
        expect(closed).toEqual(['second']);
      });

      it.each(['push', 'replace'] as const)(
        "one that closes while the page's own %s is put off leaves it to land",
        async (how) => {
          const { travel, land, index } = fakeNavigation({ defers: true });
          const { rerender } = render(pair(true, false));
          await landed(land);
          history[`${how}State`]({ page: 'next' }, '', '?next');
          rerender(pair(false, false));
          await landed(land);
          await settled();
          expect(location.search).toBe('?next');
          expect((history.state as { page: string }).page).toBe('next');
          // A push leaves the dialog's entry under it, for the next Back but one to step over.
          expect(index()).toBe(how === 'push' ? 2 : 0);
          if (how === 'replace') return;
          await act(() => travel(-1));
          expect(index()).toBe(1);
        },
      );

      it("one that opens while the page's own push is put off waits for it to land", async () => {
        const { travel, land, index } = fakeNavigation({ defers: true });
        const closed: string[] = [];
        const { rerender } = render(pair(false, false, closed));
        history.pushState({ page: 'next' }, '', '?next');
        rerender(pair(true, false, closed));
        await landed(land);
        expect(location.search).toBe('?next');
        expect(index()).toBe(2);
        await act(() => travel(-1));
        expect(closed).toEqual(['first']);
        expect(index()).toBe(1);
      });

      it('one that opens while the app answers a reload itself adds its entry at once', async () => {
        const { travel, reload, index } = fakeNavigation();
        const closed: string[] = [];
        const { rerender } = render(pair(false, false, closed));
        reload(true);
        rerender(pair(true, false, closed));
        await act(async () => {});
        expect(index()).toBe(1);
        reload(false);
        await act(() => travel(-1));
        expect(closed).toEqual(['first']);
      });

      it("one that opens while the page's own push is put off adds its entry once that fails", async () => {
        const { land, index, cancel } = fakeNavigation({ defers: true });
        const { rerender } = render(pair(true, false));
        await landed(land);
        history.pushState({ page: 'next' }, '', '?next');
        rerender(pair(true, true));
        cancel();
        await landed(land);
        await landed(land);
        expect(index()).toBe(2);
        expect(mark()).toMatchObject({ open: [expect.any(String), expect.any(String)] });
      });

      it('one that opens while the module steps off a closed one keeps the address the page wrote', async () => {
        const { travel, land, index } = fakeNavigation({ defers: true });
        const closed: string[] = [];
        const { rerender } = render(pair(true, false, closed));
        await landed(land);
        history.replaceState(history.state, '', '?item=2');
        land();
        rerender(pair(false, false, closed));
        await act(async () => {});
        fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
        rerender(pair(false, true, closed));
        await settled();
        fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
        await landed(land);
        expect(location.search).toBe('?item=2');
        expect(index()).toBe(1);
        await act(() => travel(-1));
        expect(closed).toEqual(['second']);
        expect(location.search).toBe('?item=2');
      });

      it('one that closes, its address replaced, as another opens over it leaves that one its entry', async () => {
        const { travel, land, index, traverseTo } = fakeNavigation({ defers: true });
        const closed: string[] = [];
        const { rerender } = render(pair(true, false, closed));
        await landed(land);
        history.replaceState(history.state, '', '?item=2');
        land();
        rerender(pair(false, true, closed));
        // The module's queued step, if it takes one, comes before the write lands.
        await act(async () => {});
        await landed(land);
        await settled();
        expect(traverseTo).not.toHaveBeenCalled();
        expect(index()).toBe(2);
        expect(location.search).toBe('?item=2');
        await act(() => travel(-1));
        expect(closed).toEqual(['second']);
      });

      it('one that closes, its address replaced, is stepped off once the one opened over it closes unlanded', async () => {
        const { land, index, refuse } = fakeNavigation({ defers: true });
        const { rerender } = render(pair(true, false));
        await landed(land);
        history.replaceState(history.state, '', '?item=2');
        land();
        rerender(pair(false, true));
        await act(async () => {});
        // Its push is cancelled, and nothing takes its place.
        refuse(true);
        rerender(pair(false, false));
        refuse(false);
        await act(async () => {});
        await landed(land);
        await settled();
        await landed(land);
        expect(index()).toBe(0);
        expect(location.search).toBe('?item=2');
      });

      it("one that closes, its address replaced, while the page's own push is put off leaves it to land", async () => {
        const { land, index, traverseTo } = fakeNavigation({ defers: true });
        const { rerender } = render(pair(true, false));
        await landed(land);
        history.replaceState(history.state, '', '?item=2');
        land();
        history.pushState({ page: 'next' }, '', '?next');
        rerender(pair(false, false));
        await act(async () => {});
        await landed(land);
        await settled();
        expect(traverseTo).not.toHaveBeenCalled();
        expect(location.search).toBe('?next');
        expect(index()).toBe(2);
      });

      it('Back before the entry of the one on top lands closes that one, not the one below', async () => {
        const { travel, land, index } = fakeNavigation({ defers: true });
        const closed: string[] = [];
        const { rerender } = render(pair(true, false, closed));
        await landed(land);
        rerender(pair(true, true, closed));
        await act(() => travel(-1));
        expect(closed).toEqual(['second']);
        rerender(pair(true, false, closed));
        // The one below adds its entry again at the next press, and Back closes it.
        fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
        await landed(land);
        expect(index()).toBe(1);
        await act(() => travel(-1));
        expect(closed).toEqual(['second', 'first']);
      });

      it('Back before the entry of the one on top lands asks it, and keeps the order if it stays open', async () => {
        const { travel, land, index } = fakeNavigation({ defers: true });
        const closed: string[] = [];
        const { rerender } = render(pair(true, false, closed));
        await landed(land);
        rerender(pair(true, true, closed));
        await act(() => travel(-1));
        fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
        await landed(land);
        expect(index()).toBe(2);
        await act(() => travel(-1));
        expect(closed).toEqual(['second', 'second']);
      });

      it.each([true, false])(
        "the page's replace lands on its own entry before the routers hear of it (a router answered the step: %s)",
        async (answered) => {
          const { land, index } = fakeNavigation({ defers: true });
          const { rerender } = render(pair(true, false));
          await landed(land);
          history.replaceState({ page: 'list' }, '', '?list');
          land();
          const heard: string[] = [];
          const hear = () => heard.push(location.search);
          window.addEventListener('popstate', hear);
          rerender(pair(false, false));
          await settled();
          expect(index()).toBe(0);
          expect(heard).toEqual([]);
          // The answer takes the place of the write put off.
          if (answered) history.replaceState({ page: 'form' }, '', location.pathname);
          await landed(land);
          window.removeEventListener('popstate', hear);
          expect(heard).toEqual(['?list']);
          expect(location.search).toBe('?list');
          expect(history.state).toMatchObject({ page: 'list' });
        },
      );
    });

    it('Back from one opened over a closed one, its address replaced, takes one step, a router writing the entry first', async () => {
      const { travel, index, traverseTo } = fakeNavigation();
      const closed: string[] = [];
      const page = (first: boolean, second: boolean) => (
        <>
          <Surface open={first} onClose={() => closed.push('first')} />
          <Surface
            open={second}
            onClose={() => {
              closed.push('second');
              rerender(page(false, false));
            }}
          />
        </>
      );
      const { rerender } = render(page(true, false));
      history.replaceState(history.state, '', '?draft');
      rerender(page(false, true));
      await settled();
      expect(index()).toBe(2);
      router.answer = () => history.replaceState(history.state, '');
      await act(() => travel(-1));
      await settled();
      expect(closed).toEqual(['second']);
      expect(traverseTo).not.toHaveBeenCalled();
      expect(index()).toBe(1);
    });

    it('a closed one, its mark lost to a router on Back, still takes no Back of its own', async () => {
      const { travel, land, index } = fakeNavigation({ defers: true });
      const page = (first: boolean, second: boolean) => (
        <>
          <Surface open={first} onClose={() => {}} />
          <Surface open={second} onClose={() => rerender(page(false, false))} />
        </>
      );
      const landed = async () => {
        for (let i = 0; i < 6; i += 1) {
          land();
          await act(async () => {});
        }
      };
      const { rerender } = render(page(true, false));
      await landed();
      history.replaceState(history.state, '', '?draft');
      land();
      rerender(page(false, true));
      await landed();
      expect(index()).toBe(2);
      router.answer = () => {
        history.replaceState({ router: 1 }, '');
        land();
      };
      await act(() => travel(-1));
      await settled();
      expect(index()).toBe(1);
      expect(history.back).not.toHaveBeenCalled();
      await act(() => travel(-1));
      await settled();
      expect(history.back).toHaveBeenCalledTimes(1);
      vi.restoreAllMocks();
    });

    it('a jump over two dialogs closes both, the one opened last first', async () => {
      const { travel } = fakeNavigation();
      const closed: string[] = [];
      const page = (first: boolean, second: boolean) => (
        <>
          <Surface open enabled={first} onClose={() => closed.push('first')} />
          <Surface open enabled={second} onClose={() => closed.push('second')} />
        </>
      );
      const { rerender } = render(page(true, false));
      rerender(page(true, true));
      // Both off as the page moves on, then taking up their entries again, the upper one first.
      history.pushState({}, '', '?map');
      rerender(page(false, false));
      await travel(-1);
      await settled();
      rerender(page(false, true));
      rerender(page(true, true));
      await act(() => travel(-2));
      expect(closed).toEqual(['second', 'first']);
    });

    it('a jump back to a page kept with two dialogs, onto the lower one, closes neither', async () => {
      const { travel, index } = fakeNavigation();
      const closed: string[] = [];
      const page = (shown: boolean, both = shown) => (
        <>
          <Surface open enabled={shown} onClose={() => closed.push('first')} />
          <Surface open enabled={both} onClose={() => closed.push('second')} />
        </>
      );
      const { rerender } = render(page(true, false));
      rerender(page(true));
      history.pushState({}, '', '?map');
      rerender(page(false));
      await act(() => travel(-2));
      rerender(page(true));
      await settled();
      expect(closed).toEqual([]);
      expect(history.back).not.toHaveBeenCalled();
      expect(index()).toBe(2);
    });

    it('a dialog whose entry the browser dropped from a long history stays open on a step', async () => {
      const { travel, drop } = fakeNavigation();
      const { getByText, getByTestId } = render(<Controlled />);
      act(() => getByText('open').click());
      history.pushState({ page: 2 }, '', '?2');
      history.pushState({ page: 3 }, '', '?3');
      // The page's own entry and the dialog's, as the 51st is added.
      drop(2);
      await act(() => travel(-1));
      expect(getByTestId('state').textContent).toBe('open');
    });

    it("a Back from the page's own entry over an open dialog never takes a step more", async () => {
      const { travel, index } = fakeNavigation();
      const { getByText } = render(<OuterClosable />);
      history.pushState({ page: 'q' }, '', '?q');
      history.pushState({ page: 'r' }, '', '?r');
      act(() => getByText('inner').click());
      await act(() => travel(-1));
      // On the page's second push, marked with the dialog below; that one closes from code.
      act(() => getByText('close outer').click());
      await act(() => travel(-1));
      await settled();
      expect(history.back).not.toHaveBeenCalled();
      expect(index()).toBe(2);
      expect(location.search).toBe('?q');
    });

    it("a dialog on the page's push, the one below closed by its button, closes alone on Back", async () => {
      fakeNavigation();
      function Trio() {
        const [outer, setOuter] = useState(true);
        const [inner, setInner] = useState(false);
        return (
          <>
            <button onClick={() => setInner(true)}>inner</button>
            <button onClick={() => setOuter(false)}>close outer</button>
            <span data-testid="state">{`${outer ? 'outer' : ''} ${inner ? 'inner' : ''}`}</span>
            <Nest open={outer} onClose={() => setOuter(false)} />
            <Nest open={inner} onClose={() => setInner(false)} />
          </>
        );
      }
      const { getByText, getByTestId } = render(<Trio />);
      // A router's push from inside the outer dialog, then a dialog over it, closed by Back.
      history.pushState({ router: 'tab' }, '', '?tab=2');
      fireEvent.pointerDown(getByText('inner'));
      act(() => getByText('inner').click());
      await back();
      fireEvent.pointerDown(getByText('close outer'));
      act(() => getByText('close outer').click());
      await settled();
      expect(location.search).toBe('?tab=2');
      // The page's entry was never the outer dialog's: one opened on it now adds its own, and Back
      // takes that alone, the page staying where it is.
      fireEvent.pointerDown(getByText('inner'));
      act(() => getByText('inner').click());
      await back();
      expect(getByTestId('state').textContent).toBe(' ');
      expect(location.search).toBe('?tab=2');
    });

    it("the page's push keeps being the page's through a step that carries a replace onto it", async () => {
      fakeNavigation();
      function Trio() {
        const [outer, setOuter] = useState(true);
        const [inner, setInner] = useState(false);
        return (
          <>
            <button onClick={() => setInner(true)}>inner</button>
            <button onClick={() => setInner(false)}>close inner</button>
            <button onClick={() => setOuter(false)}>close outer</button>
            <span data-testid="state">{`${outer ? 'outer' : ''} ${inner ? 'inner' : ''}`}</span>
            <Nest open={outer} onClose={() => setOuter(false)} />
            <Nest open={inner} onClose={() => setInner(false)} />
          </>
        );
      }
      const { getByText, getByTestId } = render(<Trio />);
      history.pushState({ router: 'tab' }, '', '?tab=2');
      fireEvent.pointerDown(getByText('inner'));
      act(() => getByText('inner').click());
      fireEvent.pointerDown(getByText('close inner'));
      act(() => {
        getByText('close inner').click();
        history.replaceState({ router: 'tab3' }, '', '?tab=3');
      });
      await settled();
      expect(location.search).toBe('?tab=3');
      expect(getByTestId('state').textContent).toBe('outer ');
      fireEvent.pointerDown(getByText('close outer'));
      act(() => getByText('close outer').click());
      await settled();
      fireEvent.pointerDown(getByText('inner'));
      act(() => getByText('inner').click());
      await back();
      expect(getByTestId('state').textContent).toBe(' ');
      expect(location.search).toBe('?tab=3');
    });

    it("Back from a router's push onto a dead entry whose state the router rewrote steps on", async () => {
      const { travel, index } = fakeNavigation();
      // A router that writes the entry a Back lands on without the mark, before the module hears it.
      const router = () => history.replaceState({ router: 'restored' }, '');
      window.addEventListener('popstate', router);
      const { getByText } = render(<Controlled />);
      act(() => getByText('open').click());
      // "Save and go": the dialog closes, and the router pushes the next page.
      act(() => getByText('close').click());
      history.pushState({ router: 'done' }, '', '?done');
      await travel(-1);
      window.removeEventListener('popstate', router);
      await settled();
      expect(history.back).toHaveBeenCalledTimes(1);
      expect(index()).toBe(0);
    });

    it('a jump of two entries from a dead entry to one at the same address goes no further', async () => {
      const { travel, index } = fakeNavigation();
      history.pushState({ page: 'list' }, '');
      const { getByText } = render(<Controlled />);
      act(() => getByText('open').click());
      act(() => getByText('close').click());
      // The Back button's list, two entries back: past the page's own entry below the dead one.
      await travel(-2);
      await settled();
      expect(history.back).not.toHaveBeenCalled();
      expect(index()).toBe(0);
    });

    it("Forward from a dead entry onto the page's push at the same address stays there", async () => {
      const { travel, index } = fakeNavigation();
      const { getByText } = render(<Controlled />);
      act(() => getByText('open').click());
      act(() => getByText('close').click());
      // The page's push after the close, at the same address, then Back onto the dead entry.
      history.pushState({ page: 'tab' }, '');
      await travel(-1);
      await travel(1);
      await settled();
      expect(history.back).not.toHaveBeenCalled();
      expect(index()).toBe(2);
    });

    describe('a replace that loads another document from an open dialog', () => {
      /** jsdom loads no document: `load` stands for what the browser does with the address. */
      function stubLoad(load: (url: string) => void) {
        const replace = vi.fn(load);
        const real = window.location;
        vi.stubGlobal(
          'location',
          new Proxy({} as Location, {
            get: (_, name) =>
              name === 'replace' ? replace : (Reflect.get(real, name, real) as unknown),
          }),
        );
        return replace;
      }

      const open = () => {
        const view = render(<Controlled />);
        act(() => view.getByText('open').click());
        return view;
      };

      it("is made from the page's own entry, and a press while it loads adds no entry", async () => {
        const { traverseTo, index, leave } = fakeNavigation();
        const load = stubLoad((url) => void leave(url));
        open();
        expect(index()).toBe(1);
        expect(leave('/list').defaultPrevented).toBe(true);
        await settled();
        expect(traverseTo).toHaveBeenCalledExactlyOnceWith('start');
        expect(load).toHaveBeenCalledExactlyOnceWith('/list');
        fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
        await settled();
        expect(index()).toBe(0);
      });

      it.each(['the page lets it through', "the page's own guard refuses it"])(
        'is asked for once when the browser refuses the step down: %s',
        async (how) => {
          const { traverseTo, index, leave, listen } = fakeNavigation();
          traverseTo.mockImplementation(() => {
            const committed = Promise.reject<void>(new DOMException('Cancelled', 'AbortError'));
            return { committed, finished: committed };
          });
          const held: boolean[] = [];
          const load = stubLoad((url) => void held.push(leave(url).defaultPrevented));
          const { getByTestId } = open();
          const refuses = how !== 'the page lets it through';
          if (refuses) listen('navigate', (event) => event.preventDefault());
          leave('/list');
          await settled();
          expect(traverseTo).toHaveBeenCalledTimes(1);
          expect(load).toHaveBeenCalledExactlyOnceWith('/list');
          expect(held).toEqual([refuses]);
          expect(getByTestId('state').textContent).toBe('open');
          expect(index()).toBe(1);
        },
      );

      it('answered by the app itself, it leaves the dialog an entry for Back, and the next is left to the app', async () => {
        const { traverseTo, index, leave, travel } = fakeNavigation();
        // The app's `intercept()`: the page stays, on the entry it replaced.
        const load = stubLoad((url) => {
          if (!leave(url).defaultPrevented) history.replaceState(null, '', url);
        });
        const { getByTestId } = open();
        expect(leave('?step=2').defaultPrevented).toBe(true);
        await settled();
        expect(load).toHaveBeenCalledExactlyOnceWith('?step=2');
        expect(getByTestId('state').textContent).toBe('open');
        fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
        expect(index()).toBe(1);
        expect(leave('?step=3').defaultPrevented).toBe(false);
        await settled();
        expect(traverseTo).toHaveBeenCalledTimes(1);
        await act(() => travel(-1));
        expect(getByTestId('state').textContent).toBe('closed');
        expect(index()).toBe(0);
        expect(location.search).toBe('?step=2');
      });

      it("only a fragment away from the page's own entry, it loads once and the dialog keeps its place", async () => {
        const { index, leave } = fakeNavigation();
        const router = vi.fn();
        window.addEventListener('popstate', router);
        let depth = 0;
        const load = stubLoad((url) => {
          depth += 1;
          if (depth > 5) throw new RangeError('It calls itself');
          leave(url, true);
          history.replaceState(null, '', url);
          window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
        });
        const { getByTestId } = open();
        history.replaceState(history.state, '', '?draft');
        leave('#part');
        await settled();
        expect(load).toHaveBeenCalledExactlyOnceWith('#part');
        // The page's router hears the fragment, as without a dialog.
        expect(router).toHaveBeenCalledTimes(1);
        window.removeEventListener('popstate', router);
        fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
        expect(index()).toBe(1);
        // A real load is still taken from the page's own entry.
        expect(leave('/list').defaultPrevented).toBe(true);
        expect(getByTestId('state').textContent).toBe('open');
      });

      it("over a push of the page's from inside another, it takes that page's own entry", async () => {
        const { index, leave, traverseTo } = fakeNavigation();
        stubLoad(() => {});
        const { getByText } = render(<OverPair />);
        history.pushState({ page: 'q' }, '', '?q');
        history.pushState({ page: 'p' }, '', '?p');
        act(() => getByText('inner').click());
        expect(index()).toBe(4);
        expect(leave('/list').defaultPrevented).toBe(true);
        await settled();
        expect(traverseTo).toHaveBeenCalledTimes(1);
        expect(index()).toBe(3);
      });

      it("from a fragment's entry inside the dialog, it takes the page's own entry", async () => {
        const { index, leave } = fakeNavigation();
        stubLoad(() => {});
        open();
        // A link to a fragment: an entry with no state, then its `popstate`.
        history.pushState(null, '', '#details');
        window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
        expect(index()).toBe(2);
        expect(leave('/list').defaultPrevented).toBe(true);
        await settled();
        expect(index()).toBe(0);
      });

      it('refused while the push of a dialog over another is put off, it leaves both an entry', async () => {
        const { index, land, leave, listen, travel } = fakeNavigation({
          defers: true,
          silent: true,
        });
        stubLoad((url) => void leave(url));
        const closed: string[] = [];
        const page = (second: boolean) => (
          <>
            <Surface open onClose={() => closed.push('first')} />
            <Surface open={second} onClose={() => closed.push('second')} />
          </>
        );
        const { rerender } = render(page(false));
        land();
        rerender(page(true));
        listen('navigate', (event) => {
          if ((event as Event & { navigationType?: string }).navigationType === 'replace')
            event.preventDefault();
        });
        leave('/list');
        await settled();
        expect(index()).toBe(0);
        fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
        for (let i = 0; i < 4; i += 1) {
          land();
          await act(async () => {});
        }
        expect(index()).toBe(2);
        await act(() => travel(-1));
        expect(closed).toEqual(['second']);
      });

      it('is left alone when the page has refused it already', async () => {
        const { traverseTo, index, leave, listen } = fakeNavigation();
        const load = stubLoad(() => {});
        listen('navigate', (event) => event.preventDefault());
        open();
        leave('/list');
        await settled();
        expect(traverseTo).not.toHaveBeenCalled();
        expect(load).not.toHaveBeenCalled();
        expect(index()).toBe(1);
      });

      it.each([
        ["the page's own navigation guard", 'navigate'],
        ['the browser’s question about unsaved changes', 'beforeunload'],
      ])('refused by %s, it leaves the dialog an entry for Back', async (_, how) => {
        const { index, leave, listen, travel } = fakeNavigation();
        const load = stubLoad((url) => {
          leave(url);
          if (how === 'beforeunload') {
            const event = new Event('beforeunload', { cancelable: true });
            event.preventDefault();
            window.dispatchEvent(event);
          }
        });
        const { getByTestId } = open();
        if (how === 'navigate') {
          listen('navigate', (event) => {
            if ((event as Event & { navigationType?: string }).navigationType === 'replace')
              event.preventDefault();
          });
        }
        leave('/list');
        await settled();
        expect(load).toHaveBeenCalledTimes(1);
        expect(getByTestId('state').textContent).toBe('open');
        // The step down took the dialog's entry: it has one again, and Back closes it alone.
        expect(index()).toBe(1);
        expect(mark()).toMatchObject({ open: [expect.any(String)] });
        await act(() => travel(-1));
        expect(getByTestId('state').textContent).toBe('closed');
        expect(index()).toBe(0);
        // And the page's own steps are its own again, for scroll restoration.
        expect(isOverlayStep('navigate')).toBe(false);
      });
    });

    describe('with steps that wait', () => {
      /** Lets the module's queued work (a microtask) and React's effects run. */
      const flushed = () => act(async () => {});

      /** An outer and an inner surface, each closed by its own button. */
      function Pair() {
        const [outer, setOuter] = useState(true);
        const [inner, setInner] = useState(true);
        return (
          <>
            <button onClick={() => setOuter(false)}>close outer</button>
            <button onClick={() => setInner(false)}>close inner</button>
            <Nest open={outer} onClose={() => setOuter(false)} />
            <Nest open={inner} onClose={() => setInner(false)} />
          </>
        );
      }

      it("a person's own step overtaking the module's is no landing: the router hears it as it is", async () => {
        const { traverseTo, steps, travel } = fakeNavigation({ waits: true });
        history.pushState({ page: 'list' }, '', '?list');
        const { getByText } = render(<Controlled />);
        act(() => getByText('open').click());
        act(() => {
          history.replaceState(null, '', '?item=2');
          getByText('close').click();
        });
        await flushed();
        expect(traverseTo).toHaveBeenCalledTimes(1);
        const router = vi.fn();
        window.addEventListener('popstate', router);
        // Two entries back, past the one the module's step is going to.
        await travel(-2);
        window.removeEventListener('popstate', router);
        expect(router).toHaveBeenCalledTimes(1);
        expect((router.mock.calls[0]![0] as PopStateEvent).state).toMatchObject({ page: 'home' });
        expect(location.search).toBe('');
        steps[0]!.cancel();
        await flushed();
        // The step is over: a surface opened now adds its entry.
        fireEvent.pointerDown(getByText('open'));
        act(() => getByText('open').click());
        expect(mark()).toMatchObject({ open: [expect.any(String)] });
      });

      it('a second close while the step is under way asks for no second step', async () => {
        const { traverseTo, steps } = fakeNavigation({ waits: true });
        const { getByText } = render(<Pair />);
        act(() => {
          history.replaceState(null, '', '?item=2');
          getByText('close inner').click();
        });
        await flushed();
        expect(traverseTo).toHaveBeenCalledTimes(1);
        act(() => getByText('close outer').click());
        await flushed();
        expect(traverseTo).toHaveBeenCalledTimes(1);
        await steps[0]!.take();
        steps[0]!.commit();
        await flushed();
        expect(location.search).toBe('?item=2');
      });

      it("a step's late rejection, after it landed, leaves the next step alone", async () => {
        const { traverseTo, steps } = fakeNavigation({ waits: true });
        const router = vi.fn();
        const { getByText } = render(<Pair />);
        // Both close in one press, with the address replaced: two entries to take away.
        act(() => {
          history.replaceState(null, '', '?item=2');
          getByText('close inner').click();
          getByText('close outer').click();
        });
        await flushed();
        await steps[0]!.take();
        expect(traverseTo).toHaveBeenCalledTimes(2);
        steps[0]!.cancel();
        await flushed();
        expect(traverseTo).toHaveBeenCalledTimes(2);
        window.addEventListener('popstate', router);
        await steps[1]!.take();
        steps[1]!.commit();
        await flushed();
        window.removeEventListener('popstate', router);
        // Its landing is the module's: the router hears only where the page is now.
        expect(router).toHaveBeenCalledTimes(1);
        expect(location.search).toBe('?item=2');
        expect(mark()).toEqual({ base: expect.any(String), open: [] });
      });

      it('a step the browser began lands, though its promise is rejected for a write while it runs', async () => {
        const { steps, index } = fakeNavigation({ waits: true });
        const router = vi.fn();
        const { getByText } = render(<Controlled />);
        act(() => getByText('open').click());
        act(() => {
          history.replaceState(null, '', '?item=2');
          getByText('close').click();
        });
        await flushed();
        steps[0]!.begin();
        // The router's own write while the step runs: Firefox rejects the step's promise, and
        // takes the step all the same.
        history.replaceState({ router: 'item' }, '', location.href);
        steps[0]!.cancel();
        await flushed();
        window.addEventListener('popstate', router);
        await steps[0]!.take();
        await flushed();
        window.removeEventListener('popstate', router);
        // Its landing is the module's: no step further, and the router hears where the page is.
        expect(router).toHaveBeenCalledTimes(1);
        expect(history.back).not.toHaveBeenCalled();
        expect(index()).toBe(0);
        expect(location.search).toBe('?item=2');
        expect(mark()).toEqual({ base: expect.any(String), open: [] });
      });

      it('a step the browser began, rejected, then overtaken by a step of the person, ends', async () => {
        const { steps, travel, index } = fakeNavigation({ waits: true });
        history.pushState({ page: 'list' }, '', '?list');
        const { getByText } = render(<Controlled />);
        act(() => getByText('open').click());
        act(() => {
          history.replaceState(null, '', '?item=2');
          getByText('close').click();
        });
        await flushed();
        steps[0]!.begin();
        steps[0]!.cancel();
        await flushed();
        // The begun step never lands: the person's own step goes elsewhere first.
        await travel(-2);
        fireEvent.pointerDown(getByText('open'));
        act(() => getByText('open').click());
        expect(index()).toBe(1);
        expect(mark()).toMatchObject({ open: [expect.any(String)] });
      });

      it('a step the browser cancels lets the page open a surface again', async () => {
        const { steps, index } = fakeNavigation({ waits: true });
        const { getByText } = render(<Controlled />);
        act(() => getByText('open').click());
        act(() => {
          history.replaceState(null, '', '?item=2');
          getByText('close').click();
        });
        await flushed();
        steps[0]!.cancel();
        await flushed();
        fireEvent.pointerDown(getByText('open'));
        act(() => getByText('open').click());
        expect(index()).toBe(2);
      });
    });

    it('never steps onto an entry of another document: the replaced entry stays', async () => {
      const { traverseTo } = fakeNavigation();
      // The page was loaded anew on the entry the surface opened on (a reload): the entry below
      // is another document's, which a step would load again.
      const navigation = (globalThis as unknown as { navigation: { entries: () => object[] } })
        .navigation;
      const entries = navigation.entries;
      navigation.entries = () =>
        entries().map((entry, at) => (at === 0 ? { ...entry, sameDocument: false } : entry));
      const { getByText } = render(<Controlled />);
      act(() => getByText('open').click());
      act(() => {
        history.replaceState(null, '', '?list');
        getByText('close').click();
      });
      await settled();
      expect(traverseTo).not.toHaveBeenCalled();
      expect(isOverlayStep('navigate')).toBe(false);
    });

    it('a press notes the replaced address for the surface on top only', async () => {
      const { traverseTo } = fakeNavigation();
      function Pair() {
        const [outer, setOuter] = useState(true);
        const [inner, setInner] = useState(false);
        useCloseOnBack({ open: outer, onClose: () => setOuter(false) });
        return (
          <>
            <button onClick={() => setInner(true)}>inner</button>
            <button onClick={() => setOuter(false)}>close outer</button>
            <Nest open={inner} onClose={() => setInner(false)} />
          </>
        );
      }
      const { getByText } = render(<Pair />);
      act(() => getByText('inner').click());
      // The page replaces the inner surface's entry, then a press, then Back closes the inner one.
      history.replaceState(history.state, '', '?draft=1');
      fireEvent.pointerDown(getByText('close outer'));
      await back();
      expect(location.search).toBe('');
      // The outer surface's entry keeps its own address: its close takes nothing away.
      act(() => getByText('close outer').click());
      await settled();
      expect(traverseTo).not.toHaveBeenCalled();
    });

    it('a surface opening while the step is under way adds its entry where it lands', async () => {
      const { index } = fakeNavigation();
      function Pair() {
        const [first, setFirst] = useState(true);
        const [second, setSecond] = useState(false);
        return (
          <>
            <button
              onClick={() => {
                history.replaceState(null, '', '?list');
                setFirst(false);
              }}
            >
              close first
            </button>
            <button onClick={() => setSecond(true)}>open second</button>
            <Nest open={first} onClose={() => setFirst(false)} />
            <Nest open={second} onClose={() => setSecond(false)} />
          </>
        );
      }
      const { getByText } = render(<Pair />);
      expect(index()).toBe(1);
      act(() => getByText('close first').click());
      // The step is asked for, but hasn't landed: the second surface adds nothing yet, which
      // the browser would put above the entry the step leaves.
      await act(() => Promise.resolve());
      const pushes = vi.mocked(history.pushState).mock.calls.length;
      act(() => getByText('open second').click());
      expect(vi.mocked(history.pushState).mock.calls.length).toBe(pushes);
      await settled();
      // Off the first surface's entry, then the second's on top of the page's own.
      expect(index()).toBe(1);
      expect(mark()).toMatchObject({ open: [expect.any(String)] });
      await back();
      expect(location.search).toBe('?list');
      expect(index()).toBe(0);
    });

    it("the page's push racing the step is made again where it lands", async () => {
      const { traverseTo, index } = fakeNavigation();
      const take = traverseTo.getMockImplementation()!;
      traverseTo.mockImplementation((key: string) => {
        // The page moves on as the step is asked for, before it commits.
        history.pushState({ page: 'next' }, '', '?next');
        return take(key);
      });
      const { getByText } = render(<Controlled />);
      act(() => getByText('open').click());
      act(() => {
        history.replaceState(null, '', '?list');
        getByText('close').click();
      });
      await settled();
      expect(location.search).toBe('?next');
      expect(index()).toBe(1);
    });

    it("a router's write after the step is taken isn't made again where it lands", async () => {
      const { traverseTo } = fakeNavigation();
      const take = traverseTo.getMockImplementation()!;
      traverseTo.mockImplementation((key: string) => {
        const step = take(key);
        // A router that heard the step first writes the state it shows for it.
        history.replaceState({ router: true }, '', location.pathname);
        return step;
      });
      const { getByText } = render(<Controlled />);
      act(() => getByText('open').click());
      act(() => {
        history.replaceState(null, '', '?list');
        getByText('close').click();
      });
      await settled();
      expect(location.search).toBe('?list');
    });

    it("the address changed in place after Escape lands on the page's entry", async () => {
      const { index } = fakeNavigation();
      const { getByText } = render(<Controlled />);
      act(() => getByText('open').click());
      act(() => getByText('close').click());
      await settled();
      expect(mark()).toMatchObject({ spent: true });
      // The page changes its address in place, on the closed dialog's entry.
      history.replaceState(null, '', '?at=b');
      await settled();
      expect(index()).toBe(0);
      expect(location.search).toBe('?at=b');
      expect(mark()).toEqual({ base: expect.any(String), open: [] });
    });

    it("a router's write answering a Back onto a closed dialog's entry takes nothing away", async () => {
      const { traverseTo } = fakeNavigation();
      const { getByText } = render(<Controlled />);
      act(() => getByText('open').click());
      act(() => getByText('close').click());
      await settled();
      // The page goes on to another page, and the person comes Back onto the closed entry: the
      // router writes it as it shows the page again.
      history.pushState({ page: 'next' }, '', '?next');
      await back();
      history.replaceState({ page: 'home', restored: true }, '', location.pathname);
      await settled();
      expect(traverseTo).not.toHaveBeenCalled();
    });

    it('a close that takes its own query off the address leaves no entry to open it again', async () => {
      const { index } = fakeNavigation();
      // The app opens the panel by adding its query.
      history.pushState({ page: 'home' }, '', '?panel=notes');
      function Panel() {
        const [open, setOpen] = useState(true);
        useCloseOnBack({ open, onClose: () => setOpen(false) });
        return (
          <button
            onClick={() => {
              history.replaceState(null, '', location.pathname);
              setOpen(false);
            }}
          >
            close
          </button>
        );
      }
      const { getByText } = render(<Panel />);
      expect(index()).toBe(2);
      act(() => getByText('close').click());
      await settled();
      // On the entry the app's push added, now without the query: Back goes to the page before.
      expect(index()).toBe(1);
      expect(location.search).toBe('');
    });
  });

  it('without the Navigation API, an address replaced in an earlier press leaves the entry spent', async () => {
    const go = vi.spyOn(history, 'back');
    const { getByText } = render(<Controlled />);
    act(() => getByText('open').click());
    // A draft kept in the address, the state (and its mark) kept.
    history.replaceState(history.state, '', '?draft=1');
    fireEvent.pointerDown(getByText('close'));
    act(() => getByText('close').click());
    await settled();
    expect(go).not.toHaveBeenCalled();
    expect(mark()).toMatchObject({ spent: true });
    history.replaceState(history.state, '', location.pathname);
  });

  it('without the Navigation API, a press notes the replaced address for the surface on top only', async () => {
    function Pair() {
      const [outer, setOuter] = useState(true);
      const [inner, setInner] = useState(false);
      useCloseOnBack({ open: outer, onClose: () => setOuter(false) });
      return (
        <>
          <button onClick={() => setInner(true)}>inner</button>
          <button onClick={() => setOuter(false)}>close outer</button>
          <Nest open={inner} onClose={() => setInner(false)} />
        </>
      );
    }
    const { getByText } = render(<Pair />);
    act(() => getByText('inner').click());
    // The page replaces the inner surface's entry, the state kept, then a press, then Back.
    history.replaceState(history.state, '', '?draft=1');
    fireEvent.pointerDown(getByText('close outer'));
    await back();
    expect(location.search).toBe('');
    // The outer surface's entry keeps its own address: its close takes nothing away.
    const go = vi.spyOn(history, 'back');
    act(() => getByText('close outer').click());
    await settled();
    expect(go).not.toHaveBeenCalled();
    expect(mark()).toMatchObject({ spent: true });
  });

  it("without the Navigation API, a close on a fragment's entry takes nothing away", async () => {
    const go = vi.spyOn(history, 'back');
    const { getByText } = render(<Controlled />);
    act(() => getByText('open').click());
    const popped = new Promise((resolve) =>
      window.addEventListener('popstate', resolve, { once: true }),
    );
    location.hash = 'details';
    await act(async () => {
      await popped;
    });
    // Closed from code, with no press since the fragment: the entry holds the dialog's mark at
    // another address only by its fragment, which is no replace of the page's.
    act(() => getByText('close').click());
    await settled();
    expect(go).not.toHaveBeenCalled();
    expect(mark()).toMatchObject({ spent: true });
    history.replaceState(history.state, '', location.pathname);
  });

  /** Two surfaces, the inner one opened over the outer one with a press. */
  function OverPair() {
    const [outer, setOuter] = useState(true);
    const [inner, setInner] = useState(false);
    return (
      <>
        <button onClick={() => setInner(true)}>inner</button>
        <span data-testid="state">{`${outer ? 'outer' : ''} ${inner ? 'inner' : ''}`}</span>
        <Nest open={outer} onClose={() => setOuter(false)} />
        <Nest open={inner} onClose={() => setInner(false)} />
      </>
    );
  }

  it("Back off the page's push under an open dialog is a step to another page, not an overlay's", async () => {
    const { getByText, getByTestId } = render(<OverPair />);
    history.pushState({ router: 'tab' }, '', '?tab=2');
    fireEvent.pointerDown(getByText('inner'));
    act(() => getByText('inner').click());
    await back();
    expect(getByTestId('state').textContent).toBe('outer ');
    // The page is on its own entry, the outer dialog open over it: Back goes to the page before.
    expect(isOverlayStep('navigate')).toBe(false);
    expect(isOverlayStep('popstate')).toBe(false);
    history.replaceState(history.state, '', location.pathname);
  });

  for (const write of ['replaceState', 'pushState'] as const) {
    it(`a dialog opened over the page's ${write} of its own, while one stays open, closes alone on Back`, async () => {
      const { getByText, getByTestId } = render(<OverPair />);
      // A router's write from inside the open dialog: another address, a state of its own.
      history[write]({ router: 'draft' }, '', '?draft=1');
      fireEvent.pointerDown(getByText('inner'));
      act(() => getByText('inner').click());
      await back();
      expect(getByTestId('state').textContent).toBe('outer ');
      if (write === 'pushState') {
        // Back off the page's own entry returns to the outer surface's, which stays open.
        await back();
        expect(getByTestId('state').textContent).toBe('outer ');
      }
      await back();
      expect(getByTestId('state').textContent).toBe(' ');
      expect(location.search).toBe('');
    });
  }

  /** Two surfaces with buttons: open the inner one, close the outer one. */
  function OuterClosable() {
    const [outer, setOuter] = useState(true);
    const [inner, setInner] = useState(false);
    return (
      <>
        <button onClick={() => setInner(true)}>inner</button>
        <button onClick={() => setOuter(false)}>close outer</button>
        <span data-testid="state">{`${outer ? 'outer' : ''} ${inner ? 'inner' : ''}`}</span>
        <Nest open={outer} onClose={() => setOuter(false)} />
        <Nest open={inner} onClose={() => setInner(false)} />
      </>
    );
  }

  it("without the Navigation API, a press on the page's push never gives its address to the surface below", async () => {
    const { getByText, getByTestId } = render(<OuterClosable />);
    history.pushState({ router: 'tab' }, '', '?tab=2');
    fireEvent.pointerDown(getByText('inner'));
    act(() => getByText('inner').click());
    await back();
    // A press on the page's push, then Back to the outer surface's own entry, at its own address.
    fireEvent.pointerDown(getByTestId('state'));
    await back();
    expect(location.search).toBe('');
    expect(getByTestId('state').textContent).toBe('outer ');
    // Closed from code there: its entry was never replaced, so nothing steps.
    const go = vi.spyOn(history, 'back');
    act(() => getByText('close outer').click());
    await settled();
    expect(go).not.toHaveBeenCalled();
    expect(mark()).toMatchObject({ spent: true });
  });

  it("without the Navigation API, a dialog on the page's push, the one below closed by its button, closes alone on Back", async () => {
    const { getByText, getByTestId } = render(<OuterClosable />);
    history.pushState({ router: 'tab' }, '', '?tab=2');
    fireEvent.pointerDown(getByText('inner'));
    act(() => getByText('inner').click());
    await back();
    fireEvent.pointerDown(getByText('close outer'));
    act(() => getByText('close outer').click());
    await settled();
    fireEvent.pointerDown(getByText('inner'));
    act(() => getByText('inner').click());
    await back();
    expect(getByTestId('state').textContent).toBe(' ');
    expect(location.search).toBe('?tab=2');
    history.replaceState(history.state, '', location.pathname);
  });

  it("without the Navigation API, a dialog closed from code on the page's push takes nothing away", async () => {
    const { getByText, getByTestId } = render(<OuterClosable />);
    history.pushState({ router: 'tab' }, '', '?tab=2');
    fireEvent.pointerDown(getByText('inner'));
    act(() => getByText('inner').click());
    await back();
    expect(getByTestId('state').textContent).toBe('outer ');
    const go = vi.spyOn(history, 'back');
    act(() => getByText('close outer').click());
    await settled();
    expect(go).not.toHaveBeenCalled();
    expect(location.search).toBe('?tab=2');
    history.replaceState(history.state, '', location.pathname);
  });

  it("without the Navigation API, a person's step overtaking the module's ends it: the next surface opens", async () => {
    // The module's step never arrives (the person's own overtook it).
    vi.spyOn(history, 'back').mockImplementation(() => {});
    history.pushState({ page: 'list' }, '');
    const { getByText } = render(<Controlled />);
    act(() => getByText('open').click());
    act(() => {
      history.replaceState(history.state, '', '?item=2');
      getByText('close').click();
    });
    await settled();
    expect(history.back).toHaveBeenCalledTimes(1);
    const popped = new Promise((resolve) =>
      window.addEventListener('popstate', resolve, { once: true }),
    );
    history.go(-2);
    await act(async () => {
      await popped;
    });
    expect(mark()).toBeUndefined();
    fireEvent.pointerDown(getByText('open'));
    act(() => getByText('open').click());
    expect(mark()).toMatchObject({ open: [expect.any(String)] });
  });

  it('a surface that asks first stays open and takes the next Back too', async () => {
    const onBack = vi.fn();
    const { getByText, getByTestId } = render(<Controlled askFirst onBack={onBack} />);
    act(() => getByText('open').click());
    await back();
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(getByTestId('state').textContent).toBe('open');
    expect(mark()).toMatchObject({ open: [expect.any(String)] });
    await back();
    expect(onBack).toHaveBeenCalledTimes(2);
  });

  it('Back closes the surface on top first', async () => {
    const outer = vi.fn();
    const inner = vi.fn();
    const { rerender } = render(
      <>
        <Surface open onClose={outer} />
        <Surface open={false} onClose={inner} />
      </>,
    );
    rerender(
      <>
        <Surface open onClose={outer} />
        <Surface open onClose={inner} />
      </>,
    );
    await back();
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
  });

  it('adds nothing when off or non-modal', () => {
    const before = length();
    render(
      <>
        <Surface open enabled={false} onClose={() => {}} />
        <Surface open modal={false} onClose={() => {}} />
      </>,
    );
    expect(length()).toBe(before);
  });

  it('a non-modal surface closes on a CloseWatcher request', () => {
    const watchers: { onclose: (() => void) | null; destroy: () => void }[] = [];
    vi.stubGlobal(
      'CloseWatcher',
      class {
        onclose: (() => void) | null = null;
        destroy = vi.fn();
        constructor() {
          watchers.push(this);
        }
      },
    );
    const onClose = vi.fn();
    const { unmount } = render(<Surface open modal={false} onClose={onClose} />);
    expect(watchers).toHaveLength(1);
    watchers[0]!.onclose?.();
    expect(onClose).toHaveBeenCalledTimes(1);
    unmount();
    expect(watchers[0]!.destroy).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('a non-modal surface still open after a close request (it refused) watches again', async () => {
    const watchers: { onclose: (() => void) | null; destroy: () => void }[] = [];
    vi.stubGlobal(
      'CloseWatcher',
      class {
        onclose: (() => void) | null = null;
        destroy = vi.fn();
        constructor() {
          watchers.push(this);
        }
      },
    );
    const onClose = vi.fn();
    render(<Surface open modal={false} onClose={onClose} />);
    act(() => watchers[0]!.onclose?.());
    expect(onClose).toHaveBeenCalledTimes(1);
    // A watcher that has closed takes no more requests: the next gesture needs a new one.
    expect(watchers).toHaveLength(2);
    act(() => watchers[1]!.onclose?.());
    expect(onClose).toHaveBeenCalledTimes(2);
    // One that closes makes none.
    const { rerender } = render(<Surface open modal={false} onClose={() => {}} />);
    const made = watchers.length;
    rerender(<Surface open={false} modal={false} onClose={() => {}} />);
    expect(watchers).toHaveLength(made);
    vi.unstubAllGlobals();
  });

  it('a non-modal surface passes over a close request that comes with Escape', async () => {
    const watchers: { onclose: (() => void) | null; destroy: () => void }[] = [];
    vi.stubGlobal(
      'CloseWatcher',
      class {
        onclose: (() => void) | null = null;
        destroy = vi.fn();
        constructor() {
          watchers.push(this);
        }
      },
    );
    const onClose = vi.fn();
    render(<Surface open modal={false} onClose={onClose} />);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    watchers[0]!.onclose?.();
    expect(onClose).not.toHaveBeenCalled();
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
    expect(watchers).toHaveLength(2);
    watchers[1]!.onclose?.();
    expect(onClose).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });

  it('under StrictMode, opening adds one entry', () => {
    const before = length();
    render(
      <StrictMode>
        <Surface open onClose={() => {}} />
      </StrictMode>,
    );
    expect(length()).toBe(before + 1);
  });

  it('a dialog that asks first with its question inside it: Back closes the question, then asks again', async () => {
    const go = vi.spyOn(history, 'back');
    const { getByText, getByTestId } = render(<Composer />);
    act(() => getByText('open').click());
    await back();
    expect(getByTestId('state').textContent).toBe('open asking');
    // The question's entry is on top: Back closes it, and the composer stays, with its entry.
    await back();
    expect(getByTestId('state').textContent).toBe('open');
    expect(mark()).toMatchObject({ open: [expect.any(String)] });
    await back();
    expect(getByTestId('state').textContent).toBe('open asking');
    act(() => getByText('discard').click());
    expect(getByTestId('state').textContent).toBe('closed');
    go.mockClear();
    await back();
    // The entry the two left is spent: one Back leaves the page.
    await waitFor(() => expect(go).toHaveBeenCalledTimes(2));
    go.mockRestore();
  });

  it('after Back closed a surface, Forward onto its entry and Back step over it', async () => {
    const { getByText } = render(<Controlled />);
    act(() => getByText('open').click());
    await back();
    const forward = new Promise((resolve) =>
      window.addEventListener('popstate', resolve, { once: true }),
    );
    history.forward();
    await act(async () => {
      await forward;
    });
    const go = vi.spyOn(history, 'back');
    await back();
    await waitFor(() => expect(go).toHaveBeenCalledTimes(2));
    go.mockRestore();
  });

  it("a closed one under two of the page's own pushes still takes no Back of its own", async () => {
    const { getByText } = render(<Controlled />);
    act(() => getByText('open').click());
    act(() => getByText('close').click());
    await settled();
    history.pushState({ page: 2 }, '', '?2');
    history.pushState({ page: 3 }, '', '?3');
    const go = vi.spyOn(history, 'back');
    await back();
    await back();
    await settled();
    expect(go).toHaveBeenCalledTimes(2);
    await back();
    // The Back off the closed one's entry, then the step on past the page's own.
    await waitFor(() => expect(go).toHaveBeenCalledTimes(4));
    go.mockRestore();
  });

  it('Forward onto a dead entry goes on forward where the Navigation API says it can', async () => {
    const { getByText } = render(<Controlled />);
    act(() => getByText('open').click());
    await back();
    vi.stubGlobal('navigation', { canGoForward: true });
    const step = vi.spyOn(history, 'forward');
    const forward = new Promise((resolve) =>
      window.addEventListener('popstate', resolve, { once: true }),
    );
    history.forward();
    await act(async () => {
      await forward;
    });
    expect(step).toHaveBeenCalledTimes(2);
    step.mockRestore();
    vi.unstubAllGlobals();
  });

  it('opened before any user activation, adds its entry at the first press', () => {
    const activation = { hasBeenActive: false };
    vi.stubGlobal(
      'navigator',
      Object.assign(Object.create(navigator), { userActivation: activation }),
    );
    const before = length();
    render(<Surface open onClose={() => {}} />);
    expect(length()).toBe(before);
    // A press that grants no activation (a touch's pointerdown) changes nothing.
    fireEvent.pointerDown(document.body);
    expect(length()).toBe(before);
    activation.hasBeenActive = true;
    fireEvent.pointerUp(document.body);
    expect(length()).toBe(before + 1);
    vi.unstubAllGlobals();
  });

  it('after a Back, a surface that asks first adds its entry again at the next activation', async () => {
    vi.stubGlobal(
      'navigator',
      Object.assign(Object.create(navigator), {
        userActivation: { hasBeenActive: true, isActive: true },
      }),
    );
    const { getByText, getByTestId } = render(<Controlled askFirst />);
    act(() => getByText('open').click());
    expect(mark()).toMatchObject({ open: [expect.any(String)] });
    await back();
    expect(getByTestId('state').textContent).toBe('open');
    // No press or key since the Back: an entry added now may make Chromium skip the page's own.
    expect(mark()).toMatchObject({ open: [] });
    // Escape grants no activation, nor does a touch's pointerdown.
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(mark()).toMatchObject({ open: [] });
    fireEvent.keyDown(document.body, { key: 'Enter' });
    expect(mark()).toMatchObject({ open: [expect.any(String)] });
    vi.unstubAllGlobals();
  });

  it('after a Back, a touch or pen pointerdown grants nothing, and a mouse one does', async () => {
    vi.stubGlobal(
      'navigator',
      Object.assign(Object.create(navigator), {
        userActivation: { hasBeenActive: true, isActive: true },
      }),
    );
    const { getByText } = render(<Controlled askFirst />);
    act(() => getByText('open').click());
    await back();
    expect(mark()).toMatchObject({ open: [] });
    // The browser grants an activation at the end of a touch or a pen's press, never its start.
    fireEvent.pointerDown(document.body, { pointerType: 'touch' });
    expect(mark()).toMatchObject({ open: [] });
    fireEvent.pointerDown(document.body, { pointerType: 'pen' });
    expect(mark()).toMatchObject({ open: [] });
    fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
    expect(mark()).toMatchObject({ open: [expect.any(String)] });
    vi.unstubAllGlobals();
  });

  it("after a Back, a mouse's pointerup grants nothing, and a touch's or a pen's does", async () => {
    vi.stubGlobal(
      'navigator',
      Object.assign(Object.create(navigator), {
        userActivation: { hasBeenActive: true, isActive: true },
      }),
    );
    const { getByText } = render(<Controlled askFirst />);
    act(() => getByText('open').click());
    await back();
    expect(mark()).toMatchObject({ open: [] });
    // The release of the mouse's own back button arrives after the step it took.
    fireEvent.pointerUp(document.body, { pointerType: 'mouse' });
    expect(mark()).toMatchObject({ open: [] });
    fireEvent.pointerUp(document.body, { pointerType: 'touch' });
    expect(mark()).toMatchObject({ open: [expect.any(String)] });
    await back();
    expect(mark()).toMatchObject({ open: [] });
    fireEvent.pointerUp(document.body, { pointerType: 'pen' });
    expect(mark()).toMatchObject({ open: [expect.any(String)] });
    vi.unstubAllGlobals();
  });

  it('after a Back no surface heard, a surface opening with no press adds no entry until one', () => {
    vi.stubGlobal(
      'navigator',
      Object.assign(Object.create(navigator), {
        userActivation: { hasBeenActive: true, isActive: true },
      }),
    );
    const before = length();
    // A step through history while nothing was open: the module wasn't listening for surfaces.
    fireEvent.popState(window);
    render(<Surface open onClose={() => {}} />);
    expect(length()).toBe(before);
    fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
    expect(length()).toBe(before + 1);
    vi.unstubAllGlobals();
  });

  it('after a Back no surface heard, the press that opens a surface adds its entry at once', () => {
    vi.stubGlobal(
      'navigator',
      Object.assign(Object.create(navigator), {
        userActivation: { hasBeenActive: true, isActive: true },
      }),
    );
    const before = length();
    fireEvent.popState(window);
    const { getByText } = render(<Controlled />);
    const opener = getByText('open');
    fireEvent.mouseDown(opener);
    act(() => opener.click());
    expect(length()).toBe(before + 1);
    expect(mark()).toMatchObject({ open: [expect.any(String)] });
    vi.unstubAllGlobals();
  });

  it('after a Back, an event the browser gave no activation adds no entry', async () => {
    const activation = { hasBeenActive: true, isActive: true };
    vi.stubGlobal(
      'navigator',
      Object.assign(Object.create(navigator), { userActivation: activation }),
    );
    const { getByText } = render(<Controlled askFirst />);
    act(() => getByText('open').click());
    await back();
    expect(mark()).toMatchObject({ open: [] });
    // A key the browser didn't count (`isActive` still false as it arrives) changes nothing.
    activation.isActive = false;
    fireEvent.keyDown(document.body, { key: 'Enter' });
    expect(mark()).toMatchObject({ open: [] });
    activation.isActive = true;
    fireEvent.keyDown(document.body, { key: 'Enter' });
    expect(mark()).toMatchObject({ open: [expect.any(String)] });
    vi.unstubAllGlobals();
  });

  it('after a Back closed a surface, the press that opens one again adds its entry at once', async () => {
    vi.stubGlobal(
      'navigator',
      Object.assign(Object.create(navigator), {
        userActivation: { hasBeenActive: true, isActive: true },
      }),
    );
    const { getByText, getByTestId } = render(<Controlled />);
    act(() => getByText('open').click());
    await back();
    expect(getByTestId('state').textContent).toBe('closed');
    const opener = getByText('open');
    fireEvent.mouseDown(opener);
    act(() => opener.click());
    expect(mark()).toMatchObject({ open: [expect.any(String)] });
    vi.unstubAllGlobals();
  });

  it('closed before any user activation, adds nothing', () => {
    const activation = { hasBeenActive: false };
    vi.stubGlobal(
      'navigator',
      Object.assign(Object.create(navigator), { userActivation: activation }),
    );
    const before = length();
    const { rerender } = render(<Surface open onClose={() => {}} />);
    rerender(<Surface open={false} onClose={() => {}} />);
    activation.hasBeenActive = true;
    fireEvent.pointerDown(document.body);
    expect(length()).toBe(before);
    vi.unstubAllGlobals();
  });

  it('a history write that throws never breaks opening, and arms nothing', async () => {
    history.pushState({ page: 'second' }, '');
    const push = vi.spyOn(history, 'pushState').mockImplementation(() => {
      throw new DOMException('Too many calls', 'SecurityError');
    });
    const replace = vi.spyOn(history, 'replaceState').mockImplementation(() => {
      throw new DOMException('Too many calls', 'SecurityError');
    });
    const onClose = vi.fn();
    expect(() => render(<Surface open onClose={onClose} />)).not.toThrow();
    push.mockRestore();
    replace.mockRestore();
    await back();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("one surface's throwing handler doesn't stop the others closing", async () => {
    const report = vi.fn();
    vi.stubGlobal('reportError', report);
    const outer = vi.fn();
    const { rerender } = render(
      <>
        <Surface open onClose={outer} />
        <Surface open={false} onClose={() => {}} />
      </>,
    );
    const failure = new Error('handler failed');
    rerender(
      <>
        <Surface open onClose={outer} />
        <Surface
          open
          onClose={() => {
            throw failure;
          }}
        />
      </>,
    );
    const popped = new Promise((resolve) =>
      window.addEventListener('popstate', resolve, { once: true }),
    );
    history.go(-2);
    await act(async () => {
      await popped;
    });
    expect(outer).toHaveBeenCalledTimes(1);
    expect(report).toHaveBeenCalledWith(failure);
    vi.unstubAllGlobals();
  });

  it('a link to a fragment inside the dialog closes nothing and keeps the mark', async () => {
    const onClose = vi.fn();
    render(<Surface open onClose={onClose} />);
    const opened = mark();
    const popped = new Promise((resolve) =>
      window.addEventListener('popstate', resolve, { once: true }),
    );
    location.hash = 'details';
    await act(async () => {
      await popped;
    });
    expect(onClose).not.toHaveBeenCalled();
    // One more step down to the page's own entry.
    expect(mark()).toEqual({ ...(opened as object), under: -1 });
    // Back returns to the dialog's entry (the fragment goes); the next Back closes the dialog.
    await back();
    expect(onClose).not.toHaveBeenCalled();
    await back();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('a jump back onto an older fragment of the page is no fragment link: the dialog closes', async () => {
    const navigation = { currentEntry: { index: 0 } };
    vi.stubGlobal('navigation', navigation);
    history.pushState(null, '', '#older');
    history.pushState(null, '', location.pathname);
    navigation.currentEntry.index = 2;
    const onClose = vi.fn();
    render(<Surface open onClose={onClose} />);
    navigation.currentEntry.index = 1;
    const popped = new Promise((resolve) =>
      window.addEventListener('popstate', resolve, { once: true }),
    );
    history.go(-2);
    await act(async () => {
      await popped;
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('one rule for closeOnBack and closedBy', () => {
    expect(closeOnBackEnabled(undefined)).toBe(true);
    expect(closeOnBackEnabled(undefined, 'closerequest')).toBe(true);
    expect(closeOnBackEnabled(undefined, 'none')).toBe(false);
    expect(closeOnBackEnabled(true, 'none')).toBe(true);
    expect(closeOnBackEnabled(false, 'any')).toBe(false);
  });

  it('closedBy="none" adds no entry unless enabled; enabled, Back holds the surface', async () => {
    const before = length();
    const onClose = vi.fn();
    const { rerender } = render(<Surface open closedBy="none" onClose={onClose} />);
    expect(length()).toBe(before);
    rerender(<Surface open enabled closedBy="none" onClose={onClose} />);
    expect(length()).toBe(before + 1);
    await back();
    expect(onClose).not.toHaveBeenCalled();
    await waitFor(() => expect(mark()).toMatchObject({ open: [expect.any(String)] }));
    // closedBy is read when Back comes: an app that lets the person close it again is heard.
    rerender(<Surface open enabled closedBy="any" onClose={onClose} />);
    await back();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('a non-modal surface with closedBy="none" passes over a close request and watches again', () => {
    const watchers: { onclose: (() => void) | null; destroy: () => void }[] = [];
    vi.stubGlobal(
      'CloseWatcher',
      class {
        onclose: (() => void) | null = null;
        destroy = vi.fn();
        constructor() {
          watchers.push(this);
        }
      },
    );
    const onClose = vi.fn();
    render(<Surface open enabled modal={false} closedBy="none" onClose={onClose} />);
    act(() => watchers[0]!.onclose?.());
    expect(onClose).not.toHaveBeenCalled();
    expect(watchers).toHaveLength(2);
    vi.unstubAllGlobals();
  });

  it("a router that rewrites the entry's state without the mark, then Cancel: the entry is still spent", async () => {
    const { getByText } = render(<Controlled />);
    act(() => getByText('open').click());
    // A router's refresh or replace keeps its own state and drops ours.
    history.replaceState({ page: 'home', tree: 'refreshed' }, '');
    const go = vi.spyOn(history, 'back');
    act(() => getByText('close').click());
    // The same address: no step (a navigation the close started would be cancelled by it). The
    // mark last seen on this address stands in, and is stamped back, spent.
    expect(mark()).toMatchObject({ open: [expect.any(String)], spent: true });
    expect((history.state as { tree: string }).tree).toBe('refreshed');
    await settled();
    expect(go).not.toHaveBeenCalled();
    await back();
    // One Back leaves the page: the spent entry is stepped over.
    await waitFor(() => expect(go).toHaveBeenCalledTimes(2));
  });

  it("a router that rewrites the entry's state without the mark, then Back: it closes, with no extra step", async () => {
    const { getByText, getByTestId } = render(<Controlled />);
    act(() => getByText('open').click());
    history.replaceState({ page: 'home', tree: 'refreshed' }, '');
    const go = vi.spyOn(history, 'back');
    await back();
    expect(getByTestId('state').textContent).toBe('closed');
    expect(go).toHaveBeenCalledTimes(1);
  });

  it('a surface opened over an entry a router rewrote stamps the mark back first', () => {
    const { rerender } = render(
      <>
        <Surface open onClose={() => {}} />
        <Surface open={false} onClose={() => {}} />
      </>,
    );
    const first = mark() as { open: string[] };
    history.replaceState({ page: 'home' }, '');
    rerender(
      <>
        <Surface open onClose={() => {}} />
        <Surface open onClose={() => {}} />
      </>,
    );
    expect(mark()).toMatchObject({ open: [first.open[0], expect.any(String)] });
  });

  it("notes the mark of the entry it loads on, before a router rewrites the entry's state", async () => {
    history.replaceState(
      { page: 'home', __windmorphOverlay: { base: 'loaded', open: ['old'] } },
      '',
    );
    vi.resetModules();
    const fresh = await import('./close-on-back');
    const freshMark = await import('./overlay-mark');
    // The Pages Router replaces the state as it starts, without the mark.
    history.replaceState({ page: 'home' }, '');
    expect(freshMark.isOverlayStep('navigate')).toBe(false);
    expect(freshMark.isOverlayStep('popstate')).toBe(true);
    fresh.resetCloseOnBackForTests();
  });

  it('scroll restoration reads the marks without loading the history code', async () => {
    history.replaceState(
      { page: 'home', __windmorphOverlay: { base: 'loaded', open: ['old'] } },
      '',
    );
    vi.resetModules();
    vi.doMock('./close-on-back', () => {
      throw new Error('use-scroll-restoration loaded close-on-back');
    });
    const restoration = await import('./use-scroll-restoration');
    expect(restoration.useScrollRestoration).toBeTypeOf('function');
    // The page loaded on an overlay's entry: the mark is noted all the same.
    const freshMark = await import('./overlay-mark');
    history.replaceState({ page: 'home' }, '');
    expect(freshMark.isOverlayStep('popstate')).toBe(true);
    vi.doUnmock('./close-on-back');
    freshMark.noteSeenMark(null);
  });

  it('tells scroll restoration a step leaves an overlay entry', () => {
    render(<Surface open onClose={() => {}} />);
    expect(isOverlayStep('navigate')).toBe(true);
    expect(isOverlayStep('popstate')).toBe(true);
  });
});
