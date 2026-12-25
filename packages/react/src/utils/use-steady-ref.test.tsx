import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TopAppBar } from '../components/app-bar/TopAppBar';
import { Button } from '../components/button/Button';
import { ButtonGroup } from '../components/button-group/ButtonGroup';
import { PickerDialog } from '../components/date-picker/PickerDialog';
import { Dialog } from '../components/dialog/Dialog';
import { IconButton } from '../components/icon-button/IconButton';
import { List, ListItem } from '../components/list/List';
import { Menu, MenuItem, MenuTrigger } from '../components/menu/Menu';
import { NavigationBar, NavigationBarItem } from '../components/navigation/NavigationBar';
import { PullToRefresh } from '../components/pull-to-refresh/PullToRefresh';
import { SearchBar } from '../components/search/SearchBar';
import { BottomSheet } from '../components/sheet/BottomSheet';
import { SideSheet } from '../components/sheet/SideSheet';
import { RichTooltip, RichTooltipTrigger } from '../components/tooltip/Tooltip';
import { LIVE_REGION_DELAY } from './announce';

/*
 * A ref written in the JSX (`ref={(element) => …}`, or a form library's register function) is a
 * new function each time the app renders. What a component keeps between renders must outlast
 * that: with `useObjectRef`'s object in its dependencies an effect started over (2026-12-24).
 * `ChipSet` and `Autocomplete` have theirs in their own tests.
 */

const nextFrame = () => act(() => new Promise((resolve) => requestAnimationFrame(resolve)));
const flush = () => act(() => new Promise((resolve) => setTimeout(resolve, 30)));

const seen: (Element | null)[] = [];
/** A new function on each call, as one written in the JSX. */
const inlineRef = () => (element: Element | null) => void seen.push(element);

/** Renders the same element again, with a new ref. */
function renderTwice(element: () => ReactElement) {
  const { rerender } = render(element());
  return () => rerender(element());
}

async function scrollWindow(y: number) {
  window.scrollY = y;
  window.dispatchEvent(new Event('scroll'));
  await nextFrame();
}

afterEach(() => {
  vi.useRealTimers();
  window.scrollY = 0;
  seen.length = 0;
});

describe('a ref written in the JSX', () => {
  it('reports a dialog as opened once', async () => {
    const onOpened = vi.fn();
    const again = renderTwice(() => (
      <Dialog defaultOpen aria-label="Rename" ref={inlineRef()} onOpened={onOpened}>
        <Button>Save</Button>
      </Dialog>
    ));
    await waitFor(() => expect(onOpened).toHaveBeenCalledTimes(1));
    again();
    await flush();
    expect(onOpened).toHaveBeenCalledTimes(1);
  });

  it('leaves focus where the person put it in an open dialog', async () => {
    const again = renderTwice(() => (
      <Dialog defaultOpen aria-label="Terms" ref={inlineRef()}>
        <Button>Agree</Button>
      </Dialog>
    ));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Agree' })).toHaveFocus());
    // A press on its text puts focus on the panel.
    const panel = screen.getByRole('alertdialog', { name: 'Terms' });
    act(() => panel.focus());
    again();
    await flush();
    expect(panel).toHaveFocus();
  });

  it.each<[string, (content: ReactElement) => ReactElement]>([
    [
      'Dialog',
      (content) => <Dialog defaultOpen aria-label="Files" ref={inlineRef()} children={content} />,
    ],
    [
      'BottomSheet',
      (content) => (
        <BottomSheet defaultOpen aria-label="Files" ref={inlineRef()} children={content} />
      ),
    ],
    [
      'SideSheet',
      (content) => <SideSheet defaultOpen title="Files" ref={inlineRef()} children={content} />,
    ],
    [
      'PickerDialog',
      (content) => (
        <PickerDialog
          defaultOpen
          variant="date"
          confirmButton={<Button>OK</Button>}
          aria-label="Files"
          ref={inlineRef()}
          children={content}
        />
      ),
    ],
  ])('leaves a menu opened from a %s its focus and its Escape', async (_name, surface) => {
    const again = renderTwice(() =>
      surface(
        <MenuTrigger>
          <Button>Sort</Button>
          <Menu aria-label="Sort by">
            <MenuItem key="name">Name</MenuItem>
            <MenuItem key="date">Date</MenuItem>
          </Menu>
        </MenuTrigger>,
      ),
    );
    const sort = screen.getByRole('button', { name: 'Sort' });
    act(() => sort.focus());
    await userEvent.keyboard('{Enter}{ArrowDown}');
    const date = screen.getByRole('menuitem', { name: 'Date' });
    expect(date).toHaveFocus();
    again();
    await flush();
    expect(date).toHaveFocus();
    // The menu is still the overlay on top: Escape closes it, not what it opened from.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    expect(sort).toBeVisible();
    expect(sort).toHaveFocus();
  });

  it.each<[string, () => ReactElement, () => HTMLElement]>([
    [
      'an open menu',
      () => (
        <MenuTrigger defaultOpen>
          <Button>Sort</Button>
          <Menu aria-label="Sort by" ref={inlineRef()}>
            <MenuItem key="name">Name</MenuItem>
            <MenuItem key="date">Date</MenuItem>
          </Menu>
        </MenuTrigger>
      ),
      () => screen.getByRole('menuitem', { name: 'Date' }),
    ],
    [
      'a control inside a list item',
      () => (
        <List aria-label="Files" selectionMode="single" ref={inlineRef()}>
          <ListItem key="notes" trailing={<IconButton icon={<svg />} aria-label="Delete" />}>
            Notes
          </ListItem>
        </List>
      ),
      () => screen.getByRole('button', { name: 'Delete' }),
    ],
  ])('leaves focus in %s', async (_name, element, focused) => {
    const again = renderTwice(element);
    await flush();
    const target = focused();
    // Twice: a list sends the first focus from outside to its row.
    act(() => target.focus());
    act(() => target.focus());
    expect(target).toHaveFocus();
    again();
    await flush();
    expect(target).toHaveFocus();
  });

  it('leaves a menu opened from a persistent rich tooltip its Escape', async () => {
    const again = renderTwice(() => (
      <RichTooltipTrigger persistent defaultOpen>
        <Button>Storage</Button>
        <RichTooltip title="Storage" ref={inlineRef()}>
          <MenuTrigger>
            <Button>Sort</Button>
            <Menu aria-label="Sort by">
              <MenuItem key="name">Name</MenuItem>
            </Menu>
          </MenuTrigger>
        </RichTooltip>
      </RichTooltipTrigger>
    ));
    await userEvent.click(screen.getByRole('button', { name: 'Sort' }));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    again();
    await flush();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    expect(screen.getByRole('button', { name: 'Sort' })).toBeInTheDocument();
  });

  it('keeps focus in a standard side sheet when the control holding it leaves', async () => {
    function Files() {
      const [step, setStep] = useState(1);
      return (
        <SideSheet
          variant="standard"
          aria-label="Files"
          title="Files"
          closeButton={false}
          ref={inlineRef()}
          actions={<IconButton icon={<svg />} aria-label="Help" />}
        >
          {step === 1 ? <Button onPress={() => setStep(2)}>Next</Button> : <p>Step 2</p>}
        </SideSheet>
      );
    }
    render(<Files />);
    act(() => screen.getByRole('button', { name: 'Next' }).focus());
    await userEvent.keyboard('{Enter}');
    expect(screen.getByText('Step 2')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Help' })).toHaveFocus());
  });

  it("keeps the caret where the person types in a search bar's open view", async () => {
    function Search() {
      const [query, setQuery] = useState('');
      return (
        <SearchBar
          aria-label="Search"
          value={query}
          onChange={setQuery}
          defaultExpanded
          inputRef={inlineRef()}
        />
      );
    }
    render(<Search />);
    const input = screen.getByRole('searchbox', { name: 'Search' });
    await waitFor(() => expect(input).toHaveFocus());
    await userEvent.keyboard('boat{ArrowLeft}{ArrowLeft}{ArrowLeft}rx');
    expect(input).toHaveValue('brxoat');
  });

  it('announces a pending button once', () => {
    document.querySelector('[data-windmorph-announcer]')?.remove();
    vi.useFakeTimers();
    const button = (pending: boolean) => (
      <Button ref={inlineRef()} pending={pending}>
        Save
      </Button>
    );
    const { rerender } = render(button(false));
    act(() => vi.advanceTimersByTime(LIVE_REGION_DELAY));
    act(() => screen.getByRole('button').focus());
    rerender(button(true));
    rerender(button(true));
    expect(document.querySelector('[data-windmorph-announcer]')).toHaveTextContent(
      /^Save, Loading$/,
    );
  });

  it('leaves a navigation bar and an app bar that scrolled away where they are', async () => {
    const again = renderTwice(() => (
      <>
        <TopAppBar
          title="Inbox"
          scrollBehavior="enter-always"
          data-testid="top"
          ref={inlineRef()}
        />
        <NavigationBar
          aria-label="Main"
          scrollBehavior="hide-on-scroll"
          data-testid="bottom"
          ref={inlineRef()}
        >
          <NavigationBarItem icon={<svg />} href="/home">
            Home
          </NavigationBarItem>
          <NavigationBarItem icon={<svg />} href="/files">
            Files
          </NavigationBarItem>
          <NavigationBarItem icon={<svg />} href="/people">
            People
          </NavigationBarItem>
        </NavigationBar>
      </>
    ));
    const offsets = () =>
      [
        ['top', '--m3-app-bar-offset'],
        ['bottom', '--m3-nav-bar-offset'],
      ].map(([name, offset]) => screen.getByTestId(name!).style.getPropertyValue(offset!));
    for (const name of ['top', 'bottom']) {
      Object.defineProperty(screen.getByTestId(name), 'offsetHeight', {
        configurable: true,
        value: 64,
      });
    }
    await scrollWindow(400);
    expect(offsets()).toEqual(['-64px', '-64px']);
    again();
    expect(offsets()).toEqual(['-64px', '-64px']);
  });

  it('goes on with a pull to refresh', () => {
    const onRefresh = vi.fn();
    const again = renderTwice(() => (
      <PullToRefresh ref={inlineRef()} onRefresh={onRefresh}>
        <p>Messages</p>
      </PullToRefresh>
    ));
    const target = screen.getByText('Messages');
    const touch = (type: 'touchstart' | 'touchmove' | 'touchend', y: number) => {
      const point = { identifier: 1, clientX: 20, clientY: y, target };
      const event = new Event(type, { bubbles: true, cancelable: type !== 'touchend' });
      Object.defineProperties(event, {
        touches: { value: type === 'touchend' ? [] : [point] },
        changedTouches: { value: [point] },
      });
      act(() => void target.dispatchEvent(event));
    };
    touch('touchstart', 0);
    touch('touchmove', 100);
    again();
    touch('touchmove', 240);
    touch('touchend', 240);
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('keeps a pressed button in a group at its width', async () => {
    const again = renderTwice(() => (
      <ButtonGroup aria-label="Actions" ref={inlineRef()}>
        <Button>One</Button>
        <Button>Two</Button>
      </ButtonGroup>
    ));
    const [one, two] = screen.getAllByRole('button') as [HTMLElement, HTMLElement];
    for (const button of [one, two]) {
      button.getBoundingClientRect = () => ({ width: 100 }) as DOMRect;
      button.firstElementChild!.getBoundingClientRect = () => ({ width: 60 }) as DOMRect;
    }
    await userEvent.pointer({ keys: '[MouseLeft>]', target: one });
    expect(one.style.flexBasis).toBe('115px');
    again();
    expect([one.style.flexBasis, two.style.flexBasis]).toEqual(['115px', '85px']);
    await userEvent.pointer({ keys: '[/MouseLeft]', target: one });
  });
});
