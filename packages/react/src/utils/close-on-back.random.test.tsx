import { act, cleanup, render } from '@testing-library/react';
import { Activity, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetCloseOnBackForTests, useCloseOnBack } from './close-on-back';
import { STATE_KEY } from './overlay-mark';

// Random walks from fixed seeds, since three audits each found a sequence no written test had
// (2026-12-26): overlays opened by a press or by the app, closed, one of them refusing to; links;
// steps of one and two entries; presses; in some, a history that drops its oldest entries. Checked:
// - a Back of one closes at most one overlay, and none on the way to another page; a Forward none;
// - with every open overlay sure to have its entry, a Back closes the one opened last, and a Back
//   of two closes from the last one down;
// - a Back does nothing, or leaves the page, only with no such overlay open (or its page dropped);
// - no entry is added with no press since the last step through history.
// - a link lands on its page, also where an overlay closes at the same moment.
// In a third kind of browser an app puts each push and replace off before it commits: overlays open
// together there, and close before their entry has landed. In a fourth, a guard of the app's refuses
// them all at times.
// Where the model can't tell whether an overlay has its entry, only the first and last hold. A
// failure names its seed and steps, the shortest first.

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
  id: number;
  state: unknown;
  href: string;
}

type Kind =
  | 'with the Navigation API'
  | 'without it'
  | 'with it, and navigations the app puts off'
  | 'with it, and navigations the app refuses at times';

/** A tab's history whose steps land when the test says, with or without the Navigation API. */
function fakeHistory(kind: Kind, most: number) {
  const withNavigation = kind !== 'without it';
  let next = 0;
  const entry = (state: unknown, href: string): Entry => ({
    key: `e${(next += 1)}`,
    id: next,
    state,
    href,
  });
  let entries = [entry({ route: 'p' }, 'https://app.test/p')];
  let index = 0;
  const steps: number[] = [];
  let pending: (() => void) | undefined;
  const listeners = new Map<string, Set<(event: Event) => void>>();
  const fire = (type: string, init: object) => {
    const event = Object.assign(new Event(type), init);
    for (const listener of listeners.get(type) ?? []) listener(event);
  };
  const tell = (navigationType: string) => fire('currententrychange', { navigationType });
  // Any other navigation takes the place of one not landed yet.
  const cancel = () => {
    if (!pending) return;
    pending = undefined;
    fire('navigateerror', {});
  };
  const navigate = (commit: () => void) => {
    cancel();
    if (tab.refuses) fire('navigateerror', {});
    else if (kind === 'with it, and navigations the app puts off') pending = commit;
    else commit();
  };
  const tab = {
    /** Whether the person pressed since the last step through history. */
    pressed: true,
    /** Whether the browser dropped the oldest entry, past the most it keeps. */
    dropped: false,
    addedWithoutPress: false,
    left: false,
    /** Whether the app's guard refuses every push and replace now. */
    refuses: false,
    index: () => index,
    key: () => entries[index]!.key,
    length: () => entries.length,
    route: () => (entries[index]!.state as { route: string }).route,
    /** Lands the write the app put off (`precommitHandler`), and those asked for as it lands. */
    async land() {
      while (pending) {
        const commit = pending;
        pending = undefined;
        commit();
        await Promise.resolve();
      }
    },
    /** Takes the step, and those the module asks for as it lands. */
    travel(delta: number) {
      // The browser ignores a jump past either end; its Back button leaves the page.
      if (Math.abs(delta) > 1 && !entries[index + delta]) return;
      steps.push(delta);
      while (steps.length > 0 && !tab.left) {
        cancel();
        index += steps.shift()!;
        if (index < 0) {
          index = 0;
          tab.left = true;
          return;
        }
        tab.pressed = false;
        tell('traverse');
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
      // A push refused waits for the next press.
      if (STATE_KEY in state && tab.refuses) tab.pressed = false;
      navigate(() => {
        entries = [...entries.slice(0, index + 1), entry(state, href ?? entries[index]!.href)];
        index += 1;
        if (entries.length > most) {
          entries.shift();
          index -= 1;
          tab.dropped = true;
        }
        tell('push');
      });
    },
    replaceState(state: unknown, _: string, href?: string) {
      navigate(() => {
        const { key, href: old } = entries[index]!;
        entries[index] = { key, id: (next += 1), state, href: href ?? old };
        tell('replace');
      });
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
            const { key, id } = entries[index]!;
            return { index, key, id: String(id), sameDocument: true };
          },
          get transition() {
            const { id } = entries[index]!;
            return pending ? { from: { id: String(id) } } : null;
          },
          get canGoForward() {
            return index < entries.length - 1;
          },
          addEventListener: (type: string, listener: (event: Event) => void) => {
            listeners.set(type, (listeners.get(type) ?? new Set()).add(listener));
          },
          removeEventListener: (type: string, listener: (event: Event) => void) =>
            listeners.get(type)?.delete(listener),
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

async function walk(seed: number, browser: Kind) {
  const withNavigation = browser !== 'without it';
  const random = seeded(seed);
  const tab = fakeHistory(browser, random(4) === 0 ? 5 : 50);
  // One that asks first, and stays open; none in half the walks.
  const refuses = random(2) === 0 ? OVERLAYS[random(OVERLAYS.length)] : undefined;
  const log: string[] = [];
  // Open overlays; `opened` when, or at the last Back one refused; `armed` once each must have its
  // entry; `after` the Back that took it; `unsure` where it may have taken up an old one.
  let clock = 0;
  const seen = new Set<string>();
  // Without the Navigation API a second link says nothing of where its entry lies: one a walk.
  let linked = false;
  interface Open {
    name: string;
    armed: boolean;
    opened: number;
    after?: number;
    unsure?: boolean;
    /** Opened before, so an entry of its own may be in history still. */
    again?: boolean;
    leftAt?: string;
  }
  let model: Open[] = [];
  const closed: string[] = [];
  let setOpen: (name: string, open: boolean) => void = () => {};
  let setRoute: (route: string) => void = () => {};
  function Layer({ name, open }: { name: string; open: boolean }) {
    useCloseOnBack({
      open,
      onClose: () => {
        closed.push(name);
        if (name !== refuses) setOpen(name, false);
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
  // The one on top last.
  const shown = () =>
    model.filter(({ name }) => visible(name)).sort((one, other) => one.opened - other.opened);
  const check = (holds: boolean, rule: string) => {
    if (!holds) throw new Error(`seed ${seed}: ${rule}\n${log.join(', ')}`);
  };
  // What waited for a press gets its entry, once there is one; one that refused a Back, once
  // nothing opened since is above it.
  const arm = () => {
    if (!tab.pressed || tab.refuses) return;
    for (const own of shown().filter(({ armed }) => !armed)) {
      const { after } = own;
      if (after !== undefined && shown().some((on) => on.armed && on.opened > after)) continue;
      own.unsure ||= after !== undefined && shown().some(({ unsure }) => unsure);
      own.armed = true;
      own.after = undefined;
    }
  };
  const press = async () => {
    tab.pressed = true;
    act(() => {
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
    });
    await tab.land();
    arm();
  };
  const travel = (delta: number) => {
    const from = tab.route();
    const fromKey = tab.key();
    const before = shown();
    const known = before.every(({ unsure }) => !unsure);
    const sure = known && before.every(({ armed }) => armed);
    // In React's order, in which a page shown again has its effects run.
    const hiddenBefore = OVERLAYS.flatMap((name) =>
      model.filter((own) => own.name === name),
    ).filter((own) => !before.includes(own));
    closed.length = 0;
    tab.travel(delta);
    const gone = [...closed];
    if (delta > 0) check(gone.length === 0, `Forward closed ${gone.join(' and ')}`);
    if (delta === -1) check(gone.length <= 1, `one Back closed ${gone.join(' and ')}`);
    if (tab.left) {
      const held = before.some(({ armed, unsure }) => armed && !unsure);
      check(!held || tab.dropped, 'Back left the page with an overlay open');
      return;
    }
    const moved = tab.route() !== from;
    if (delta === -1 && sure && before.length > 0) {
      check(gone.length === 1 || moved || linked, 'a Back did nothing');
    }
    if (known) {
      const last = before.map(({ name }) => name).reverse();
      check(gone.join() === last.slice(0, gone.length).join(), `Back closed ${gone.join()}`);
    }
    // One whose entry isn't there yet closes in the place of the one whose entry went, which stays
    // open, and adds it again at the next press.
    const lost = gone.length > 0 ? before.filter(({ armed }) => armed).slice(-gone.length) : [];
    for (const own of lost.filter(({ name }) => !gone.includes(name))) {
      own.armed = false;
      own.after = clock + 1;
    }
    if (moved && delta === -1)
      check(gone.length === 0, `a Back to another page closed ${gone.join()}`);
    clock += 1;
    model = model.filter(({ name }) => !gone.includes(name) || name === refuses);
    // It waits behind those that waited already.
    const kept = model.find(({ name }) => gone.includes(name));
    if (kept) {
      kept.armed = false;
      kept.after = clock;
      kept.opened = clock;
    }
    // One still waiting may take up an entry it had before, with no press.
    for (const own of model) own.unsure ||= !own.armed && own.again;
    if (!moved) return;
    for (const own of before) if (!visible(own.name)) own.leftAt = fromKey;
    // A page come back to on the entry it was left from has its overlays' entries still.
    for (const own of hiddenBefore)
      if (visible(own.name)) {
        // On another of its page's entries, it takes up its own if that lies below.
        own.unsure ||= own.armed && own.leftAt !== tab.key();
        own.armed = own.armed && own.leftAt === tab.key();
        // A jump may land among the entries it has.
        own.unsure ||= tab.dropped || own.after !== undefined || delta !== -1;
        // Its entry gone, it waits behind those that waited already.
        if (!own.armed) own.opened = clock += 1;
      }
  };

  for (let step = 0; step < STEPS && !tab.left; step += 1) {
    const kind = random(10);
    if (kind < 4) {
      const names = OVERLAYS.filter(visible);
      const name = names[random(names.length)]!;
      if (model.some((own) => own.name === name)) continue;
      const byApp = random(3) === 0;
      log.push(`${byApp ? 'the app opens' : 'open'} ${name}`);
      if (!byApp) await press();
      const adds = (own: string) => {
        act(() => setOpen(own, true));
        // Refused, one may still take over the entry of one that closed, others wait for a press.
        const again = seen.has(own);
        const unsure = tab.refuses || (!tab.pressed && again);
        model.push({ name: own, armed: false, opened: (clock += 1), unsure, again });
        seen.add(own);
      };
      adds(name);
      // Before its entry has landed, it closes again, or another opens.
      const at = browser === 'with it, and navigations the app puts off' ? random(4) : 3;
      const other = names[random(names.length)]!;
      if (at === 0) {
        log.push('and close it');
        act(() => setOpen(name, false));
        model.pop();
      } else if (at < 3 && !model.some((own) => own.name === other)) {
        log.push(`and open ${other}`);
        adds(other);
      }
      // Back, its entry not there yet.
      if (at < 3 && random(4) === 0) {
        log.push('Back before it lands');
        travel(-1);
        continue;
      }
      await tab.land();
      arm();
    } else if (kind < 5) {
      const own = shown()[random(Math.max(1, shown().length))];
      if (!own) continue;
      log.push(`close ${own.name}`);
      if (random(2) === 0) await press();
      act(() => setOpen(own.name, false));
      model = model.filter((other) => other.name !== own.name);
      // What closing writes may land later, those that waited for it opening then.
      if (random(2) === 0 || model.some(({ armed }) => !armed)) await tab.land();
      arm();
    } else if (kind < 6) {
      if (!withNavigation && linked) continue;
      const to = tab.route() === 'p' ? 'q' : 'p';
      log.push(`link to ${to}`);
      tab.refuses = false;
      await press();
      for (const own of shown()) own.leftAt = tab.key();
      history.pushState({ route: to }, '', `https://app.test/${to}${step}`);
      const own = random(3) === 0 ? shown()[0] : undefined;
      if (own) {
        log.push(`and close ${own.name}`);
        act(() => setOpen(own.name, false));
        model = model.filter((other) => other !== own);
      }
      await tab.land();
      check(tab.route() === to, 'the link never landed');
      act(() => setRoute(to));
      await tab.land();
      // The page's own overlays, shown again, add their entries anew: last, in React's order.
      const again = OVERLAYS.filter((name) => pageOf(name) === to).flatMap((name) =>
        model.filter((own) => own.name === name),
      );
      // Before them, one that waited for those of the page left.
      model = model.filter((own) => !again.includes(own));
      arm();
      model = [
        ...model,
        ...again.map((own) => ({
          ...own,
          armed: true,
          opened: (clock += 1),
          // One that refused a Back waits for those opened since.
          unsure: own.unsure || own.after !== undefined,
          after: undefined,
        })),
      ];
      linked = !withNavigation;
    } else if (kind < 9) {
      // Without the Navigation API a jump from another page isn't told from a Back.
      const far = random(5) === 0 && !linked;
      log.push(far ? 'Back two' : 'Back');
      travel(far ? -2 : -1);
    } else if (withNavigation && tab.index() < tab.length() - 1) {
      const far = random(3) === 0;
      log.push(far ? 'Forward two' : 'Forward');
      travel(far ? 2 : 1);
    } else {
      if (browser === 'with it, and navigations the app refuses at times') {
        tab.refuses = random(2) === 0;
        log.push(tab.refuses ? 'the guard refuses' : 'the guard lets go');
      }
      log.push('press');
      await press();
    }
    check(!tab.addedWithoutPress, 'an entry was added without a press');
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

  it.each<Kind>([
    'with the Navigation API',
    'without it',
    'with it, and navigations the app puts off',
    'with it, and navigations the app refuses at times',
  ])('%s, one Back closes the overlay opened last, and only that', async (browser) => {
    const failures: string[] = [];
    for (let seed = 1; seed <= SEQUENCES; seed += 1) {
      resetCloseOnBackForTests();
      try {
        await walk(seed, browser);
      } catch (error) {
        failures.push((error as Error).message);
      }
      cleanup();
    }
    failures.sort((a, b) => a.length - b.length);
    expect(failures.slice(0, 5).join('\n\n')).toBe('');
  });
});
