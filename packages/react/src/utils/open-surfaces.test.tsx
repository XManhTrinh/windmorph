import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, cleanup, render, renderHook, screen, waitFor } from '@testing-library/react';
import {
  Activity,
  createRef,
  StrictMode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { UNSAFE_PortalProvider } from 'react-aria';
import { createRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Button } from '../components/button/Button';
import { DateField } from '../components/date-picker/DateField';
import { DatePicker } from '../components/date-picker/DatePicker';
import { PickerDialog } from '../components/date-picker/PickerDialog';
import { PickerDialogConfirmButton } from '../components/date-picker/PickerDialogConfirmButton';
import { Dialog, DialogContent } from '../components/dialog/Dialog';
import { FabMenu, FabMenuItem } from '../components/fab-menu/FabMenu';
import { Menu, MenuItem, MenuTrigger } from '../components/menu/Menu';
import { NavigationRail, NavigationRailItem } from '../components/navigation/NavigationRail';
import { SearchBar } from '../components/search/SearchBar';
import { Select } from '../components/select/Select';
import { SelectItem } from '../components/select/option-list';
import { BottomSheet } from '../components/sheet/BottomSheet';
import { SideSheet } from '../components/sheet/SideSheet';
import { RichTooltip, RichTooltipTrigger } from '../components/tooltip/Tooltip';
import {
  PopupContainer,
  useModalOpen,
  useOpenPopupBoxes,
  useOpenSurface,
  type OpenSurfaceKind,
} from '../primitives';
import { listeners } from './open-surface-store';

type Around = RefObject<Element | null>;

/** What the two hooks say: drawn, and each answer the component acted on in `told`. */
function Watch({ around, enabled, told }: { around?: Around; enabled?: boolean; told?: string[] }) {
  const modal = useModalOpen(around);
  const boxes = useOpenPopupBoxes(enabled, around);
  const answer = `${modal ? 'modal' : 'none'} ${boxes.length}`;
  useEffect(() => {
    told?.push(answer);
  });
  return <output data-testid="watch">{answer}</output>;
}
const watch = () => screen.getByTestId('watch').textContent;

/** An overlay of an app's own, drawn where it stands. */
function Own({
  kind = 'popup',
  open,
  name = 'own',
  children,
}: {
  kind?: OpenSurfaceKind;
  open?: boolean;
  name?: string;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useOpenSurface(kind, ref, open);
  return (
    <div ref={ref} data-testid={name}>
      {children}
    </div>
  );
}

const rect = (left = 10, top = 20, width = 100, height = 50) =>
  new DOMRect(left, top, width, height);
/** A list of boxes as numbers: jsdom's `DOMRect`s are all equal to a matcher. */
const sides = (boxes: readonly DOMRectReadOnly[]) =>
  boxes.map(({ left, top, width, height }) => [left, top, width, height]);
/** Where the elements that a test moves are drawn; the others are all at `rect()`. */
const places = new Map<Element, DOMRect>();
beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return places.get(this) ?? rect();
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  places.clear();
});

/** A few frames, with what they draw. */
const frames = () => act(async () => new Promise((resolve) => setTimeout(resolve, 50)));

const text = <p>Three stops</p>;
const icon = <svg />;
const MODALS: Record<string, (open: boolean) => ReactNode> = {
  Dialog: (open) => (
    <Dialog open={open} aria-label="Trip">
      <DialogContent>{text}</DialogContent>
    </Dialog>
  ),
  'PickerDialog of dates': (open) => (
    <PickerDialog
      open={open}
      aria-label="Select date"
      confirmButton={<PickerDialogConfirmButton>OK</PickerDialogConfirmButton>}
      onConfirm={() => undefined}
    >
      <DatePicker />
    </PickerDialog>
  ),
  'BottomSheet, modal': (open) => (
    <BottomSheet open={open} aria-label="Trip">
      {text}
    </BottomSheet>
  ),
  'SideSheet, modal': (open) => (
    <SideSheet open={open} title="Trip">
      {text}
    </SideSheet>
  ),
  'NavigationRail, expanded over the page': (open) => (
    <NavigationRail aria-label="Main" expanded={open} modal>
      <NavigationRailItem icon={icon}>Inbox</NavigationRailItem>
    </NavigationRail>
  ),
  'SearchBar, full screen': (open) => (
    <SearchBar aria-label="Search" view="full-screen" expanded={open}>
      {text}
    </SearchBar>
  ),
};
const POPUPS: Record<string, (open: boolean) => ReactNode> = {
  Menu: (open) => (
    <MenuTrigger open={open}>
      <Button>More</Button>
      <Menu>
        <MenuItem>Rename</MenuItem>
      </Menu>
    </MenuTrigger>
  ),
  Select: (open) => (
    <Select label="Town" open={open}>
      <SelectItem key="lyon">Lyon</SelectItem>
    </Select>
  ),
  'DateField, docked': (open) => <DateField label="Date" open={open} />,
  'SearchBar, docked': (open) => (
    <SearchBar aria-label="Search" view="docked" expanded={open}>
      {text}
    </SearchBar>
  ),
  'RichTooltip, persistent': (open) => (
    <RichTooltipTrigger persistent open={open}>
      <Button>Details</Button>
      <RichTooltip title="Shared">Visible to your team</RichTooltip>
    </RichTooltipTrigger>
  ),
  'FabMenu, its list': (open) => (
    <FabMenu open={open} icon={icon} aria-label="Create">
      <FabMenuItem icon={icon}>Reply</FabMenuItem>
      <FabMenuItem icon={icon}>Archive</FabMenuItem>
    </FabMenu>
  ),
};

describe('what is open over the page', () => {
  const page = (surface: ReactNode) => (
    <>
      <Watch />
      {surface}
    </>
  );

  it.each(Object.entries(MODALS))('%s is a modal, until it has gone', async (_, surface) => {
    const { rerender } = render(page(surface(false)));
    expect(watch()).toBe('none 0');
    rerender(page(surface(true)));
    await waitFor(() => expect(watch()).toBe('modal 0'));
    rerender(page(surface(false)));
    // Its exit plays.
    expect(watch()).toBe('modal 0');
    await waitFor(() => expect(watch()).toBe('none 0'), { timeout: 3000 });
  });

  it.each(Object.entries(POPUPS))('%s is a popup, until it has gone', async (_, surface) => {
    const { rerender } = render(page(surface(false)));
    expect(watch()).toBe('none 0');
    rerender(page(surface(true)));
    await waitFor(() => expect(watch()).toBe('none 1'));
    rerender(page(surface(false)));
    await frames();
    expect(watch()).toBe('none 1');
    await waitFor(() => expect(watch()).toBe('none 0'), { timeout: 3000 });
  });

  /** Opened from inside a `PopupContainer`, whose element is `own`. */
  const contained = (surface: ReactNode, own: Element | null) => (
    <PopupContainer element={own}>{surface}</PopupContainer>
  );
  const overlaysIn = (own: Element) => own.querySelectorAll('[data-overlay-scope]').length;

  // The FAB's list is drawn where it stands.
  const portalled = Object.entries(POPUPS).filter(([name]) => !name.startsWith('FabMenu'));
  it.each(portalled)('%s goes into a PopupContainer', async (_, surface) => {
    const own = document.body.appendChild(document.createElement('div'));
    const { rerender } = render(contained(surface(false), own));
    rerender(contained(surface(true), own));
    await waitFor(() => expect(overlaysIn(own)).toBeGreaterThan(0));
    own.remove();
  });

  it.each(Object.entries(MODALS))('%s goes over the page from one', async (_, surface) => {
    const own = document.body.appendChild(document.createElement('div'));
    const { rerender } = render(contained(surface(false), own));
    rerender(contained(surface(true), own));
    await waitFor(() => expect(overlaysIn(document.body)).toBeGreaterThan(0));
    await frames();
    expect(overlaysIn(own)).toBe(0);
    own.remove();
  });

  it('counts every component built on React Aria’s modals and popovers', () => {
    const folder = join(import.meta.dirname, '..');
    const files = readdirSync(folder, { recursive: true, encoding: 'utf8' })
      .filter((name) => /\.tsx?$/.test(name) && !name.includes('.test.'))
      .map(
        (name) =>
          [name, readFileSync(join(folder, name), 'utf8').replace(/\/\*[^]*?\*\//g, '')] as const,
      );
    const built = files.filter(([, code]) => /\buse(ModalOverlay|Popover)\(/.test(code));
    expect(built.length).toBeGreaterThan(7);
    for (const [name, code] of built) {
      const calls = (pattern: RegExp) => code.match(pattern)?.length ?? 0;
      const surfaces = calls(/= use(ModalOverlay|Popover)\(/g);
      expect(calls(/^\s*useOpenSurface\(/gm), name).toBe(surfaces);
    }
  });

  it('a standard sheet and a transient tooltip are neither', async () => {
    render(
      <>
        <Watch />
        <SideSheet variant="standard" title="Trip" defaultOpen>
          {text}
        </SideSheet>
        <RichTooltipTrigger open>
          <Button>Details</Button>
          <RichTooltip title="Shared">Visible to your team</RichTooltip>
        </RichTooltipTrigger>
      </>,
    );
    await screen.findByText('Visible to your team');
    await act(async () => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(watch()).toBe('none 0');
  });

  it('on the server nothing is open', () => {
    expect(renderToString(<Watch />)).toContain('none 0');
  });
});

describe('useModalOpen', () => {
  const asks = (around?: Around) => renderHook(() => useModalOpen(around)).result;
  const first = createRef<HTMLParagraphElement>();
  const second = createRef<HTMLParagraphElement>();
  /** One dialog opened from inside another, each holding an element. */
  const nested = (open: boolean) => (
    <Dialog open aria-label="Trip">
      <DialogContent>
        <p ref={first}>A video</p>
        <Dialog open={open} aria-label="Stop">
          <DialogContent>
            <p ref={second}>Another</p>
          </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  );

  it('counts a modal opened after the one that holds the element, none under it', async () => {
    const [underFirst, underSecond] = [asks(first), asks(second)];
    const { rerender } = render(nested(false));
    expect(underFirst.current).toBe(false);
    rerender(nested(true));
    expect([underFirst.current, underSecond.current]).toEqual([true, false]);
    rerender(nested(false));
    await waitFor(() => expect(underFirst.current).toBe(false), { timeout: 3000 });
  });

  it('modals keep their order when an Activity hides and shows them', async () => {
    const [underFirst, underSecond] = [asks(first), asks(second)];
    const tree = (mode: 'visible' | 'hidden') => <Activity mode={mode}>{nested(true)}</Activity>;
    const { rerender } = render(tree('visible'));
    expect([underFirst.current, underSecond.current]).toEqual([true, false]);
    rerender(tree('hidden'));
    await waitFor(() => expect(underFirst.current).toBe(false));
    rerender(tree('visible'));
    await frames();
    expect([underFirst.current, underSecond.current]).toEqual([true, false]);
  });

  it('one closed and opened again lies over those opened meanwhile', () => {
    const tree = (open: boolean) => (
      <>
        <Own kind="modal" open={open}>
          <p ref={first} />
        </Own>
        <Own kind="modal">
          <p ref={second} />
        </Own>
      </>
    );
    const [underFirst, underSecond] = [asks(first), asks(second)];
    const { rerender } = render(tree(true));
    expect([underFirst.current, underSecond.current]).toEqual([true, false]);
    rerender(tree(false));
    rerender(tree(true));
    expect([underFirst.current, underSecond.current]).toEqual([false, true]);
  });

  it('an overlay that passes another ref in every render keeps its place, and tells no one', () => {
    function Restless({ children }: { children: ReactNode }) {
      const ref = useRef<HTMLDivElement>(null);
      useOpenSurface('modal', {
        get current() {
          return ref.current;
        },
      });
      return <div ref={ref}>{children}</div>;
    }
    const tree = (words: string) => (
      <>
        <Restless>
          <p ref={first}>{words}</p>
        </Restless>
        <Own kind="modal">
          <p ref={second} />
        </Own>
      </>
    );
    const [underFirst, underSecond] = [asks(first), asks(second)];
    const { rerender } = render(tree('Three stops'));
    const contains = vi.spyOn(Node.prototype, 'contains');
    rerender(tree('Four stops'));
    expect(contains).not.toHaveBeenCalled();
    contains.mockRestore();
    expect([underFirst.current, underSecond.current]).toEqual([true, false]);
  });

  it('what is mounted in an open dialog is never told that one lies over it', async () => {
    const told: string[] = [];
    function Inside() {
      const ref = useRef<HTMLDivElement>(null);
      return (
        <div ref={ref}>
          <Watch around={ref} told={told} />
        </div>
      );
    }
    const tree = (more: boolean) => (
      <Dialog open aria-label="Trip">
        <DialogContent>
          {text}
          {more && <Inside />}
        </DialogContent>
      </Dialog>
    );
    const { rerender } = render(tree(false));
    rerender(tree(true));
    await frames();
    expect(new Set(told)).toEqual(new Set(['none 0']));
  });

  it('is told of nothing before its element is there', async () => {
    const told: string[] = [];
    const tree = (there: boolean) => (
      <>
        <Watch around={first} told={told} />
        {there && <p ref={first} />}
      </>
    );
    render(<Own kind="modal" />);
    const { rerender } = render(tree(false));
    await frames();
    expect(new Set(told)).toEqual(new Set(['none 0']));
    rerender(tree(true));
    expect(watch()).toBe('modal 0');
  });

  it('is right in the first paint: a modal of the same commit, an element that comes', async () => {
    const environment = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
    const before = environment.IS_REACT_ACT_ENVIRONMENT;
    // Outside `act`, which would run the effects that a browser runs after the paint.
    environment.IS_REACT_ACT_ENVIRONMENT = false;
    const container = document.body.appendChild(document.createElement('div'));
    const root = createRoot(container);
    const painted: (string | null)[] = [];
    /** What the page shows once the commit has ended. */
    function Painted() {
      useLayoutEffect(() => queueMicrotask(() => painted.push(watch())));
      return null;
    }
    const draw = async (tree: ReactNode) => {
      painted.length = 0;
      root.render(tree);
      await vi.waitFor(() => expect(painted.length).toBeGreaterThan(0));
      return painted[0];
    };
    try {
      const page = (there: boolean, key: string) => (
        <div key={key}>
          {there && <p ref={first} />}
          <Watch around={first} />
          <Own kind="modal" />
          <Painted />
        </div>
      );
      expect(await draw(page(true, 'together'))).toBe('modal 0');
      expect(await draw(page(false, 'late'))).toBe('none 0');
      expect(await draw(page(true, 'late'))).toBe('modal 0');
    } finally {
      root.unmount();
      container.remove();
      environment.IS_REACT_ACT_ENVIRONMENT = before;
    }
  });

  it('passes over a modal drawn inside the element, one whose content comes later too', () => {
    const player = createRef<HTMLDivElement>();
    function Late({ there }: { there: boolean }) {
      const ref = useRef<HTMLDivElement>(null);
      useOpenSurface('modal', ref);
      return there && <div ref={ref} />;
    }
    // The same element each time, so React doesn't draw it again with the rest.
    const watcher = <Watch around={player} />;
    const any = asks();
    const tree = (there: boolean) => (
      <>
        <div ref={player}>
          <Own kind="modal" />
          <Late there={there} />
        </div>
        {watcher}
      </>
    );
    const { rerender } = render(tree(false));
    // Where it will be drawn isn't known yet.
    expect(watch()).toBe('modal 0');
    rerender(tree(true));
    expect(watch()).toBe('none 0');
    expect(any.current).toBe(true);
  });

  it('passes over one in another document', () => {
    const other = document.implementation.createHTMLDocument();
    const ref = { current: other.body.appendChild(other.createElement('div')) };
    const { result } = renderHook(() => {
      useOpenSurface('modal', ref);
      return useModalOpen();
    });
    expect(result.current).toBe(false);
  });

  describe('a native dialog', () => {
    /** jsdom has no top layer: `:modal` is what `showModal` set. */
    const modals = new Set<Element>();
    const add = (name: string, parent: Element = document.body) => {
      const dialog = document.createElement('dialog');
      dialog.append(name);
      parent.append(dialog);
      return dialog;
    };
    const showModal = (dialog: HTMLDialogElement) => {
      modals.add(dialog);
      dialog.setAttribute('open', '');
    };
    const inside = (dialog: Element) => ({
      current: dialog.appendChild(document.createElement('div')),
    });
    /** The observers of the page that run, with what each watches, and how often one began. */
    const observing = () => {
      const running = new Map<MutationObserver, MutationObserverInit>();
      const { observe, disconnect } = MutationObserver.prototype;
      const began = vi.spyOn(MutationObserver.prototype, 'observe').mockImplementation(function (
        this: MutationObserver,
        target,
        options,
      ) {
        if (options?.attributeFilter?.includes('open')) running.set(this, options);
        observe.call(this, target, options);
      });
      vi.spyOn(MutationObserver.prototype, 'disconnect').mockImplementation(function (
        this: MutationObserver,
      ) {
        running.delete(this);
        disconnect.call(this);
      });
      return { watched: () => [...running.values()], began };
    };
    beforeEach(() => {
      const matches = Element.prototype.matches;
      vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector) {
        return selector === ':modal' ? modals.has(this) : matches.call(this, selector);
      });
    });
    afterEach(() => {
      cleanup();
      modals.clear();
      document.querySelectorAll('dialog').forEach((dialog) => dialog.remove());
    });

    it('counts while it is open, closed or taken out of the page', async () => {
      const dialog = add('Terms');
      render(<Watch />);
      showModal(dialog);
      await waitFor(() => expect(watch()).toBe('modal 0'));
      dialog.removeAttribute('open');
      await waitFor(() => expect(watch()).toBe('none 0'));
      showModal(dialog);
      await waitFor(() => expect(watch()).toBe('modal 0'));
      dialog.remove();
      await waitFor(() => expect(watch()).toBe('none 0'));
    });

    it('one opened before is there from the first answer, and a non-modal one never', async () => {
      showModal(add('Terms'));
      const told: string[] = [];
      const { unmount } = render(<Watch told={told} />);
      expect(told).toEqual(['modal 0']);
      unmount();
      document.querySelectorAll('dialog').forEach((dialog) => dialog.remove());
      add('Note').setAttribute('open', '');
      render(<Watch />);
      await frames();
      expect(watch()).toBe('none 0');
    });

    it('lies over the native ones opened before it', async () => {
      const [last, middle, early] = [add('Last'), add('Middle'), add('Early')];
      const under = [last, middle, early].map((dialog) => asks(inside(dialog)));
      const answers = () => under.map(({ current }) => current);
      showModal(early);
      await frames();
      // Two at once, against their order in the page.
      showModal(middle);
      showModal(last);
      await frames();
      expect(answers()).toEqual([false, true, true]);
      // Closed and opened again, it is the last.
      early.removeAttribute('open');
      early.setAttribute('open', '');
      await frames();
      expect(answers()).toEqual([true, true, false]);
    });

    it('lies over the library’s, whichever opened first', async () => {
      const native = add('Terms');
      const underNative = asks(inside(native));
      const underDialog = asks(first);
      showModal(native);
      render(nested(false));
      await frames();
      expect([underNative.current, underDialog.current]).toEqual([false, true]);
    });

    it('lies under one of the library’s that is drawn inside it', async () => {
      const native = add('Terms');
      const underNative = asks(inside(native));
      const underDialog = asks(first);
      showModal(native);
      render(
        <UNSAFE_PortalProvider getContainer={() => native}>{nested(false)}</UNSAFE_PortalProvider>,
      );
      await frames();
      expect(native.contains(first.current)).toBe(true);
      expect([underNative.current, underDialog.current]).toEqual([true, false]);
    });

    it('is passed over inside the element', async () => {
      const player = document.body.appendChild(document.createElement('div'));
      const under = asks({ current: player });
      const any = asks();
      showModal(add('Speed', player));
      await frames();
      expect([under.current, any.current]).toEqual([false, true]);
      player.remove();
    });

    it('is watched by one observer, for as long as a component asks', () => {
      const { watched } = observing();
      const one = renderHook(() => useModalOpen());
      const two = renderHook(() => useModalOpen());
      expect(watched()).toHaveLength(1);
      one.unmount();
      expect(watched()).toHaveLength(1);
      two.unmount();
      expect(watched()).toHaveLength(0);
      expect(listeners.size).toBe(0);
    });

    it('has the page watched for removed elements only while it is open', async () => {
      const { watched } = observing();
      const dialog = add('Terms');
      asks();
      expect(watched()).toMatchObject([{ childList: false }]);
      showModal(dialog);
      await frames();
      expect(watched()).toMatchObject([{ childList: true }]);
      dialog.removeAttribute('open');
      await frames();
      expect(watched()).toMatchObject([{ childList: false }]);
    });

    it('elements that come and go while it is open rebuild nothing and ask no one again', async () => {
      const { began } = observing();
      const dialog = add('Terms');
      const ref = inside(dialog);
      asks(ref);
      showModal(dialog);
      await frames();
      began.mockClear();
      const contains = vi.spyOn(Node.prototype, 'contains');
      const query = vi.spyOn(document, 'querySelectorAll');
      for (let count = 0; count < 5; count += 1) {
        const line = document.body.appendChild(document.createElement('p'));
        await Promise.resolve();
        line.remove();
        await Promise.resolve();
      }
      expect(contains).not.toHaveBeenCalled();
      expect(query).not.toHaveBeenCalled();
      expect(began).not.toHaveBeenCalled();
    });
  });
});

describe('useOpenPopupBoxes', () => {
  /** The frames asked for that have neither come nor been taken back. */
  const waitingFrames = () => {
    const waiting = new Set<number>();
    const { requestAnimationFrame: request, cancelAnimationFrame: cancel } = window;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      const id = request((time) => {
        waiting.delete(id);
        callback(time);
      });
      waiting.add(id);
      return id;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
      waiting.delete(id);
      cancel(id);
    });
    return waiting;
  };

  it('gives an overlay of the app’s own, and follows it as it moves without an event', async () => {
    const { result } = renderHook(() => useOpenPopupBoxes());
    const { rerender } = render(<Own open={false} />);
    await frames();
    expect(result.current).toEqual([]);
    rerender(<Own />);
    await frames();
    expect(sides(result.current)).toEqual(sides([rect()]));
    const popup = screen.getByTestId('own');
    for (const place of [rect(10, 90), rect(40, 90), rect(40, 90, 120), rect(40, 90, 120, 80)]) {
      places.set(popup, place);
      await frames();
      expect(sides(result.current)).toEqual(sides([place]));
    }
    rerender(<Own open={false} />);
    expect(result.current).toEqual([]);
  });

  it('gives the same list, and draws nothing, until a box has moved by half a pixel', async () => {
    let drawn = 0;
    const { result } = renderHook(() => {
      drawn += 1;
      return useOpenPopupBoxes();
    });
    render(<Own />);
    await frames();
    const [list, count] = [result.current, drawn];
    expect(list).toHaveLength(1);
    places.set(screen.getByTestId('own'), rect(10.1, 20.2, 100.1, 49.9));
    await frames();
    expect(result.current).toBe(list);
    expect(drawn).toBe(count);
    places.set(screen.getByTestId('own'), rect(10.5));
    await frames();
    expect(result.current[0]!.left).toBe(10.5);
    expect(drawn).toBe(count + 1);
  });

  it('leaves out one that takes no room', async () => {
    const { result } = renderHook(() => useOpenPopupBoxes());
    render(
      <>
        <Own />
        <Own name="empty" />
      </>,
    );
    places.set(screen.getByTestId('empty'), rect(10, 90, 0, 0));
    await frames();
    expect(sides(result.current)).toEqual(sides([rect()]));
  });

  it('leaves out those drawn inside the element, and is not drawn again for them', async () => {
    const player = createRef<HTMLDivElement>();
    let drawn = 0;
    const { result } = renderHook(() => {
      drawn += 1;
      return useOpenPopupBoxes(true, player);
    });
    render(
      <>
        <div ref={player}>
          <Own name="speed" />
        </div>
        <Own name="menu" />
      </>,
    );
    places.set(screen.getByTestId('menu'), rect(200));
    await frames();
    expect(sides(result.current)).toEqual(sides([rect(200)]));
    const count = drawn;
    places.set(screen.getByTestId('speed'), rect(10, 300));
    await frames();
    expect(drawn).toBe(count);
  });

  it('reads the element that is there now: one that came later, one in its place', async () => {
    let show = (_: string) => {};
    /** Draws the element by itself: the overlay's own component isn't drawn again. */
    function Content({ into }: { into: RefObject<HTMLDivElement | null> }) {
      const [name, setName] = useState('');
      useLayoutEffect(() => {
        show = setName;
      }, []);
      return name && <div key={name} ref={into} data-testid={name} />;
    }
    function Late() {
      const ref = useRef<HTMLDivElement>(null);
      useOpenSurface('popup', ref);
      return <Content into={ref} />;
    }
    const { result } = renderHook(() => useOpenPopupBoxes());
    render(<Late />);
    await frames();
    expect(result.current).toEqual([]);
    act(() => show('one'));
    await frames();
    expect(sides(result.current)).toEqual(sides([rect()]));
    act(() => show('two'));
    places.set(screen.getByTestId('two'), rect(10, 90));
    await frames();
    expect(sides(result.current)).toEqual(sides([rect(10, 90)]));
  });

  it('reads the ref that its component passed last', async () => {
    function Held() {
      const [element, hold] = useState<Element | null>(null);
      useOpenSurface('popup', { current: element });
      return <div ref={hold} />;
    }
    const { result } = renderHook(() => useOpenPopupBoxes());
    render(<Held />);
    await frames();
    expect(sides(result.current)).toEqual(sides([rect()]));
  });

  it('leaves out one in another document', async () => {
    const other = document.implementation.createHTMLDocument();
    const ref = { current: other.body.appendChild(other.createElement('div')) };
    const { result } = renderHook(() => {
      useOpenSurface('popup', ref);
      return useOpenPopupBoxes();
    });
    render(<Own />);
    places.set(ref.current, rect(200));
    await frames();
    expect(sides(result.current)).toEqual(sides([rect()]));
  });

  it('one frame at a time reads each popup once, whoever asks', async () => {
    const waiting = waitingFrames();
    renderHook(() => useOpenPopupBoxes());
    renderHook(() => useOpenPopupBoxes());
    render(
      <>
        <Own name="one" />
        <Own name="two" />
      </>,
    );
    await frames();
    expect(waiting.size).toBe(1);
    const asked = vi.mocked(window.requestAnimationFrame);
    const read = vi.mocked(Element.prototype.getBoundingClientRect);
    asked.mockClear();
    read.mockClear();
    await frames();
    expect(asked).toHaveBeenCalled();
    expect(read).toHaveBeenCalledTimes(2 * asked.mock.calls.length);
  });

  it('asks for no frame while it is off, nor with no popup open', async () => {
    const waiting = waitingFrames();
    const { result, rerender } = renderHook(({ on }) => useOpenPopupBoxes(on), {
      initialProps: { on: true },
    });
    render(<Own kind="modal" name="modal" />);
    expect(waiting.size).toBe(0);
    rerender({ on: false });
    render(<Own />);
    expect(waiting.size).toBe(0);
    expect(result.current).toEqual([]);
    rerender({ on: true });
    expect(waiting.size).toBe(1);
    await frames();
    expect(result.current).toHaveLength(1);
    rerender({ on: false });
    expect(result.current).toEqual([]);
    expect(waiting.size).toBe(0);
  });

  it('leaves no frame behind the last popup, and no frame or listener behind the last reader', async () => {
    const waiting = waitingFrames();
    const one = renderHook(() => useOpenPopupBoxes());
    const two = renderHook(() => useOpenPopupBoxes());
    const popup = render(<Own />);
    await frames();
    expect(waiting.size).toBe(1);
    popup.unmount();
    expect(waiting.size).toBe(0);
    render(<Own />);
    await frames();
    one.unmount();
    expect(waiting.size).toBe(1);
    two.unmount();
    expect(waiting.size).toBe(0);
    expect(listeners.size).toBe(0);
    vi.mocked(window.requestAnimationFrame).mockClear();
    render(<Own name="later" />);
    await frames();
    expect(window.requestAnimationFrame).not.toHaveBeenCalled();
  });

  it('counts once in Strict Mode, and not while an Activity hides it', async () => {
    const { result } = renderHook(() => useOpenPopupBoxes());
    const tree = (mode: 'visible' | 'hidden') => (
      <StrictMode>
        <Activity mode={mode}>
          <Own />
        </Activity>
      </StrictMode>
    );
    const { rerender } = render(tree('visible'));
    await waitFor(() => expect(result.current).toHaveLength(1));
    rerender(tree('hidden'));
    await waitFor(() => expect(result.current).toHaveLength(0));
    rerender(tree('visible'));
    await waitFor(() => expect(result.current).toHaveLength(1));
  });

  it('a popup is no modal, nor a modal a popup, and one may turn into the other', async () => {
    // A search turned from its docked view to the full-screen one, open all the while.
    const watcher = <Watch />;
    const tree = (kind: OpenSurfaceKind) => (
      <>
        {watcher}
        <Own kind={kind} />
      </>
    );
    const { rerender } = render(tree('modal'));
    await frames();
    expect(watch()).toBe('modal 0');
    rerender(tree('popup'));
    await frames();
    expect(watch()).toBe('none 1');
  });
});
