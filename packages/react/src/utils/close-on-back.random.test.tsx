import { act, cleanup, render } from '@testing-library/react';
import { Activity, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetCloseOnBackForTests, useCloseOnBack } from './close-on-back';
import { STATE_KEY } from './overlay-mark';

// Random walks through opening, closing, links, Back, Forward and presses, from fixed seeds: three
// audits each found a sequence no written test had (2026-12-26). They hold that one Back closes at
// most one overlay, the one opened last; that none does nothing while an overlay that has its entry
// is open, nor leaves the page then; that a Forward, or a Back to another page, closes none; and
// that no entry is added without a press. A failure names its seed and steps, the shortest first.

/** The sequences for each kind of browser, and the steps in each. */
const SEQUENCES = 400;
const STEPS = 18;

/** A small seeded generator (mulberry32). */
function seeded(seed: number) {
  let a = seed;
  return (below: number) => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % below;
  };
}

interface Entry {
  key: string;
  state: unknown;
  href: string;
}

/** A tab's history whose steps land when the test says, with or without the Navigation API. */
function fakeHistory(withNavigation: boolean) {
  let next = 0;
  const entry = (state: unknown, href: string): Entry => ({ key: `e${(next += 1)}`, state, href });
  let entries = [entry({ route: 'p' }, 'https://app.test/p')];
  let index = 0;
  const steps: number[] = [];
  const tab = {
    /** Whether the person pressed since the last step through history. */
    pressed: false,
    addedWithoutPress: false,
    left: false,
    index: () => index,
    key: () => entries[index]!.key,
    length: () => entries.length,
    route: () => (entries[index]!.state as { route: string }).route,
    /** Takes the step, and those the module asks for as it lands. */
    travel(delta: number) {
      steps.push(delta);
      while (steps.length > 0 && !tab.left) {
        index += steps.shift()!;
        if (index < 0) {
          index = 0;
          tab.left = true;
          return;
        }
        tab.pressed = false;
        act(() => {
          window.dispatchEvent(new PopStateEvent('popstate', { state: entries[index]!.state }));
        });
      }
    },
  };
  vi.stubGlobal('history', {
    get state() {
      return entries[index]!.state;
    },
    get length() {
      return entries.length;
    },
    pushState(state: object, _: string, href?: string) {
      if (STATE_KEY in state && !tab.pressed) tab.addedWithoutPress = true;
      entries = [...entries.slice(0, index + 1), entry(state, href ?? entries[index]!.href)];
      index += 1;
    },
    replaceState(state: unknown, _: string, href?: string) {
      entries[index] = { ...entries[index]!, state, href: href ?? entries[index]!.href };
    },
    back: () => steps.push(-1),
    forward: () => steps.push(1),
  });
  vi.stubGlobal('location', {
    get href() {
      return entries[index]!.href;
    },
  });
  vi.stubGlobal(
    'navigation',
    withNavigation
      ? {
          get currentEntry() {
            return { index, key: entries[index]!.key, sameDocument: true };
          },
          get canGoForward() {
            return index < entries.length - 1;
          },
          entries: () => entries.map(({ key }, at) => ({ index: at, key, sameDocument: true })),
        }
      : undefined,
  );
  return tab;
}

const PAGES = ['p', 'q'] as const;
// The layout's stay through a link; a page's are hidden with it, and shown again with it.
const OVERLAYS = ['layout1', 'p1', 'p2', 'p3', 'q1', 'q2', 'layout2'];
const pageOf = (name: string) => (name.startsWith('layout') ? undefined : name[0]);

function walk(seed: number, withNavigation: boolean) {
  const random = seeded(seed);
  const tab = fakeHistory(withNavigation);
  const log: string[] = [];
  // Open overlays, in the order their entries were added; `armed` once each must have one.
  // Without the Navigation API a second link says nothing of where its entry lies: one a walk.
  let linked = false;
  let model: { name: string; armed: boolean; leftAt?: string }[] = [];
  const closed: string[] = [];
  let setOpen: (name: string, open: boolean) => void = () => {};
  let setRoute: (route: string) => void = () => {};
  function Layer({ name, open }: { name: string; open: boolean }) {
    useCloseOnBack({
      open,
      onClose: () => {
        closed.push(name);
        setOpen(name, false);
      },
    });
    return null;
  }
  function App() {
    const [open, change] = useState<readonly string[]>([]);
    const [route, go] = useState('p');
    setOpen = (name, on) =>
      change((now) => [...now.filter((own) => own !== name), ...(on ? [name] : [])]);
    setRoute = go;
    const layer = (name: string) => <Layer key={name} name={name} open={open.includes(name)} />;
    return (
      <>
        {layer('layout1')}
        {PAGES.map((page) => (
          <Activity key={page} mode={page === route ? 'visible' : 'hidden'}>
            {OVERLAYS.filter((name) => pageOf(name) === page).map(layer)}
          </Activity>
        ))}
        {layer('layout2')}
      </>
    );
  }
  const router = () => setRoute(tab.route());
  window.addEventListener('popstate', router);
  render(<App />);

  const visible = (name: string) => (pageOf(name) ?? tab.route()) === tab.route();
  const shown = () => model.filter(({ name }) => visible(name));
  const check = (holds: boolean, rule: string) => {
    if (!holds) throw new Error(`seed ${seed}: ${rule}\n${log.join(', ')}`);
  };
  // What waited for a press gets its entry now, in the order React shows them.
  const press = () => {
    tab.pressed = true;
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    });
    const waiting = shown().filter(({ armed }) => !armed);
    model = [
      ...model.filter((own) => !waiting.includes(own)),
      ...waiting.map((own) => ({ ...own, armed: true })),
    ];
  };
  const travel = (delta: -1 | 1) => {
    const from = tab.route();
    const fromKey = tab.key();
    const before = shown();
    const sure = before.every(({ armed }) => armed);
    const hiddenBefore = model.filter((own) => !before.includes(own));
    closed.length = 0;
    tab.travel(delta);
    const gone = [...closed];
    check(!tab.addedWithoutPress, 'an entry was added without a press');
    if (delta === 1) check(gone.length === 0, `Forward closed ${gone.join(' and ')}`);
    check(gone.length <= 1, `one Back closed ${gone.join(' and ')}`);
    if (tab.left) {
      check(!before.some(({ armed }) => armed), 'Back left the page with an overlay open');
      return;
    }
    const moved = tab.route() !== from;
    if (delta === -1 && sure && before.length > 0) {
      check(gone.length === 1 || moved || linked, 'a Back did nothing');
      if (gone.length > 0) check(gone[0] === before.at(-1)!.name, `Back closed ${gone[0]} first`);
    }
    if (moved) check(gone.length === 0, `a Back to another page closed ${gone.join()}`);
    model = model.filter(({ name }) => !gone.includes(name));
    if (!moved) return;
    for (const own of before) if (!visible(own.name)) own.leftAt = fromKey;
    // A page come back to on the entry it was left from has its overlays' entries still.
    for (const own of hiddenBefore)
      if (visible(own.name)) own.armed = own.armed && own.leftAt === tab.key();
  };

  for (let step = 0; step < STEPS && !tab.left; step += 1) {
    const kind = random(10);
    if (kind < 4) {
      const names = OVERLAYS.filter(visible);
      const name = names[random(names.length)]!;
      if (model.some((own) => own.name === name)) continue;
      log.push(`open ${name}`);
      press();
      act(() => setOpen(name, true));
      model.push({ name, armed: true });
    } else if (kind < 5) {
      const own = shown()[random(Math.max(1, shown().length))];
      if (!own) continue;
      log.push(`close ${own.name}`);
      if (random(2) === 0) press();
      act(() => setOpen(own.name, false));
      model = model.filter((other) => other.name !== own.name);
    } else if (kind < 6) {
      if (!withNavigation && linked) continue;
      const to = tab.route() === 'p' ? 'q' : 'p';
      log.push(`link to ${to}`);
      press();
      for (const own of shown()) own.leftAt = tab.key();
      history.pushState({ route: to }, '', `https://app.test/${to}${step}`);
      act(() => setRoute(to));
      // The page's own overlays, shown again, add their entries anew: last, in React's order.
      const again = OVERLAYS.filter((name) => pageOf(name) === to).flatMap((name) =>
        model.filter((own) => own.name === name),
      );
      model = [
        ...model.filter((own) => !again.includes(own)),
        ...again.map((own) => ({ ...own, armed: true })),
      ];
      linked = !withNavigation;
    } else if (kind < 9) {
      log.push('Back');
      travel(-1);
    } else if (withNavigation && tab.index() < tab.length() - 1) {
      log.push('Forward');
      travel(1);
    } else {
      log.push('press');
      press();
    }
  }
  window.removeEventListener('popstate', router);
}

describe('useCloseOnBack in random sequences', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'navigator',
      Object.create(navigator, {
        userActivation: { value: { hasBeenActive: true, isActive: true } },
      }),
    );
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    resetCloseOnBackForTests();
  });

  it.each([
    ['with the Navigation API', true],
    ['without it', false],
  ])('%s, one Back closes the overlay opened last, and only that', (_, withNavigation) => {
    const failures: string[] = [];
    for (let seed = 1; seed <= SEQUENCES; seed += 1) {
      resetCloseOnBackForTests();
      try {
        walk(seed, withNavigation);
      } catch (error) {
        failures.push((error as Error).message);
      }
      cleanup();
    }
    failures.sort((a, b) => a.length - b.length);
    expect(failures.slice(0, 5).join('\n\n')).toBe('');
  });
});
