import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import { Activity, createRef, StrictMode, useRef, type ReactNode, type RefObject } from 'react';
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
import { useModalOpen, useOpenPopupBoxes, useOpenSurface } from '../primitives';

const BOX = { left: 10, top: 20, width: 100, height: 50 };
/** Each reading of the hooks, as they are drawn. */
function Watch({ around, enabled }: { around?: RefObject<Element | null>; enabled?: boolean }) {
  const modal = useModalOpen(around);
  const boxes = useOpenPopupBoxes(enabled);
  return <output data-testid="watch">{`${modal ? 'modal' : 'none'} ${boxes.length}`}</output>;
}
const watch = () => screen.getByTestId('watch').textContent;

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(BOX.left, BOX.top, BOX.width, BOX.height),
  );
});
afterEach(() => vi.restoreAllMocks());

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
  it.each(Object.entries(MODALS))('%s is a modal, until it has gone', async (_, surface) => {
    const tree = (open: boolean) => (
      <>
        <Watch />
        {surface(open)}
      </>
    );
    const { rerender } = render(tree(false));
    expect(watch()).toBe('none 0');
    rerender(tree(true));
    await waitFor(() => expect(watch()).toBe('modal 0'));
    rerender(tree(false));
    await waitFor(() => expect(watch()).toBe('none 0'), { timeout: 3000 });
  });

  it.each(Object.entries(POPUPS))('%s is a popup, with its box', async (_, surface) => {
    const tree = (open: boolean) => (
      <>
        <Watch />
        {surface(open)}
      </>
    );
    const { rerender } = render(tree(false));
    expect(watch()).toBe('none 0');
    rerender(tree(true));
    await waitFor(() => expect(watch()).toBe('none 1'));
    rerender(tree(false));
    await waitFor(() => expect(watch()).toBe('none 0'), { timeout: 3000 });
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
  it('passes over a modal that holds the element, not one over that modal', async () => {
    function Page({ second }: { second: boolean }) {
      const inside = useRef<HTMLDivElement>(null);
      return (
        <>
          <Watch around={inside} />
          <Dialog open aria-label="Trip">
            <DialogContent>
              <div ref={inside}>A video</div>
              <Dialog open={second} aria-label="Stop">
                <DialogContent>{text}</DialogContent>
              </Dialog>
            </DialogContent>
          </Dialog>
        </>
      );
    }
    const { rerender } = render(<Page second={false} />);
    await screen.findByText('A video');
    // (Read before the dialog's content was there, and again as it came.)
    await waitFor(() => expect(watch()).toBe('none 0'));
    rerender(<Page second />);
    await waitFor(() => expect(watch()).toBe('modal 0'));
    rerender(<Page second={false} />);
    await waitFor(() => expect(watch()).toBe('none 0'), { timeout: 3000 });
  });

  describe('a native dialog', () => {
    /** jsdom has no top layer: `:modal` is what `showModal` set. */
    const modals = new Set<Element>();
    const add = (name: string) => {
      const dialog = document.createElement('dialog');
      dialog.textContent = name;
      document.body.append(dialog);
      return dialog;
    };
    const showModal = (dialog: HTMLDialogElement) => {
      modals.add(dialog);
      dialog.setAttribute('open', '');
    };
    beforeEach(() => {
      const matches = Element.prototype.matches;
      vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector) {
        return selector === ':modal' ? modals.has(this) : matches.call(this, selector);
      });
    });
    afterEach(() => {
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

    it('one opened before is there from the start, and a non-modal one never', async () => {
      showModal(add('Terms'));
      const { unmount } = render(<Watch />);
      expect(watch()).toBe('modal 0');
      unmount();
      document.querySelectorAll('dialog').forEach((dialog) => dialog.remove());
      add('Note').setAttribute('open', '');
      render(<Watch />);
      await act(async () => new Promise((resolve) => setTimeout(resolve, 20)));
      expect(watch()).toBe('none 0');
    });

    it('is not over what it holds', () => {
      const dialog = add('Terms');
      const inside = { current: dialog.appendChild(document.createElement('div')) };
      showModal(dialog);
      expect(renderHook(() => useModalOpen(inside)).result.current).toBe(false);
      expect(renderHook(() => useModalOpen()).result.current).toBe(true);
    });

    it('stops watching with the last component that asks', () => {
      const stop = vi.spyOn(MutationObserver.prototype, 'disconnect');
      const first = renderHook(() => useModalOpen());
      const second = renderHook(() => useModalOpen());
      stop.mockClear();
      first.unmount();
      expect(stop).not.toHaveBeenCalled();
      second.unmount();
      expect(stop).toHaveBeenCalledOnce();
    });
  });
});

describe('useOpenPopupBoxes', () => {
  function Popup({ open }: { open?: boolean }) {
    const ref = useRef<HTMLDivElement>(null);
    useOpenSurface('popup', ref, open);
    return <div ref={ref} data-testid="popup" />;
  }
  const frame = () => act(async () => new Promise((resolve) => setTimeout(resolve, 40)));

  it('gives an overlay of the app’s own, and follows it', async () => {
    const { result } = renderHook(() => useOpenPopupBoxes());
    const { rerender } = render(<Popup open={false} />);
    await frame();
    const none = result.current;
    expect(none).toEqual([]);
    rerender(<Popup />);
    await waitFor(() => expect(result.current).toHaveLength(1));
    const first = result.current;
    expect(first[0]).toMatchObject(BOX);
    // Read again, the same.
    window.dispatchEvent(new Event('scroll'));
    await frame();
    expect(result.current).toBe(first);
    vi.mocked(Element.prototype.getBoundingClientRect).mockReturnValue(
      new DOMRect(10, 90, 100, 50),
    );
    screen.getByTestId('popup').style.top = '90px';
    await waitFor(() => expect(result.current[0]!.top).toBe(90));
    rerender(<Popup open={false} />);
    await waitFor(() => expect(result.current).toEqual([]));
  });

  it('leaves out one that takes no room', async () => {
    vi.mocked(Element.prototype.getBoundingClientRect).mockReturnValue(new DOMRect(10, 90, 0, 0));
    const { result } = renderHook(() => useOpenPopupBoxes());
    render(<Popup />);
    await frame();
    expect(result.current).toEqual([]);
  });

  it('watches nothing while it is off, or with nothing open', async () => {
    const listen = vi.spyOn(window, 'addEventListener');
    const scrolls = () => listen.mock.calls.filter(([name]) => name === 'scroll').length;
    const { result, rerender } = renderHook(({ on }) => useOpenPopupBoxes(on), {
      initialProps: { on: true },
    });
    await frame();
    expect(scrolls()).toBe(0);
    rerender({ on: false });
    const { unmount } = render(<Popup />);
    await frame();
    expect(scrolls()).toBe(0);
    expect(result.current).toEqual([]);
    rerender({ on: true });
    await waitFor(() => expect(result.current).toHaveLength(1));
    expect(scrolls()).toBe(1);
    rerender({ on: false });
    expect(result.current).toEqual([]);
    unmount();
  });

  it('leaves no listener and no frame behind', async () => {
    const added = vi.spyOn(window, 'addEventListener');
    const removed = vi.spyOn(window, 'removeEventListener');
    render(<Popup />);
    const { unmount } = renderHook(() => useOpenPopupBoxes());
    await frame();
    window.dispatchEvent(new Event('scroll'));
    unmount();
    for (const name of ['scroll', 'resize', 'transitionend']) {
      const count = (spy: typeof added | typeof removed) =>
        spy.mock.calls.filter(([event]) => event === name).length;
      expect(count(removed), name).toBe(count(added));
    }
  });

  it('counts once in Strict Mode, and not while an Activity hides it', async () => {
    const { result } = renderHook(() => useOpenPopupBoxes());
    const tree = (mode: 'visible' | 'hidden') => (
      <StrictMode>
        <Activity mode={mode}>
          <Popup />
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

  it('a popup is no modal, nor a modal a popup', async () => {
    const ref = createRef<HTMLDivElement>();
    renderHook(() => useOpenSurface('modal', ref));
    const { result } = renderHook(() => [useModalOpen(), useOpenPopupBoxes().length]);
    await frame();
    expect(result.current).toEqual([true, 0]);
  });
});
