import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Profiler, useRef } from 'react';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { axeViolations } from '../../../test/axe';
import { IconButton } from '../icon-button/IconButton';
import { TopAppBar } from './TopAppBar';
import { setMediaQueries } from '../../../test/setup';

const Icon = () => <svg viewBox="0 0 24 24" />;
const menu = <IconButton icon={<Icon />} aria-label="Menu" />;
const search = <IconButton icon={<Icon />} aria-label="Search" />;

const nextFrame = () =>
  act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));

async function scrollWindow(y: number) {
  window.scrollY = y;
  window.dispatchEvent(new Event('scroll'));
  await nextFrame();
}

afterEach(() => {
  window.scrollY = 0;
});

describe('TopAppBar', () => {
  it('opens its icon buttons’ tooltips below them (M3: in an app bar, below the element)', async () => {
    render(<TopAppBar title="Inbox" navigationIcon={menu} actions={search} />);
    await userEvent.tab();
    expect(await screen.findByRole('tooltip')).toHaveAttribute('data-placement', 'bottom');
  });

  it('renders a 64px small bar with navigation, title, subtitle and actions', async () => {
    const { container } = render(
      <TopAppBar
        title={<h1>Inbox</h1>}
        subtitle="3 unread"
        navigationIcon={menu}
        actions={search}
        className="fixed top-0"
        data-testid="bar"
      />,
    );
    const bar = screen.getByTestId('bar');
    expect(bar.tagName).toBe('HEADER');
    expect(bar).toHaveClass('fixed', 'top-0', 'w-full', 'text-on-surface');
    expect(bar).not.toHaveClass('sticky');
    const row = bar.firstElementChild!;
    expect(row).toHaveClass('min-h-[64px]', 'grid-cols-[auto_minmax(0,1fr)_auto]');
    expect(screen.getByRole('heading', { name: 'Inbox' }).parentElement).toHaveClass(
      'text-title-large',
      'truncate',
    );
    expect(screen.getByText('3 unread')).toHaveClass(
      'text-label-medium',
      'text-[color:var(--_md-comp-app-bar-subtitle-color)]',
    );
    expect(screen.getByRole('button', { name: 'Menu' }).parentElement).toHaveClass(
      'ps-[8px]',
      'pe-[4px]',
    );
    expect(screen.getByRole('button', { name: 'Search' }).parentElement).toHaveClass(
      'text-[color:var(--_md-comp-app-bar-trailing-icon-color)]',
      'gap-[8px]',
      'pe-[8px]',
    );
    expect(await axeViolations(container)).toEqual([]);
  });

  it('indents the title 16px without a navigation icon and centres it on request', () => {
    render(<TopAppBar title="Title" titleAlign="center" data-testid="bar" />);
    const title = screen.getByText('Title').parentElement!;
    expect(title).toHaveClass('ps-[16px]', 'items-center');
    expect(screen.getByTestId('bar').firstElementChild).toHaveClass(
      'grid-cols-[minmax(max-content,1fr)_auto_minmax(max-content,1fr)]',
    );
  });

  it.each([
    ['medium', false, 'min-h-[48px]', 'text-headline-medium'],
    ['medium', true, 'min-h-[72px]', 'text-headline-medium'],
    ['large', false, 'min-h-[56px]', 'text-display-small'],
    ['large', true, 'min-h-[88px]', 'text-display-small'],
  ] as const)(
    'sizes the %s bar (subtitle: %s) from Compose',
    (variant, withSubtitle, rowHeight, font) => {
      render(
        <TopAppBar
          variant={variant}
          title="Inbox"
          subtitle={withSubtitle ? 'All mail' : undefined}
          data-testid="bar"
        />,
      );
      const [row, expanded] = Array.from(screen.getByTestId('bar').children) as [
        HTMLElement,
        HTMLElement,
      ];
      expect(row).toHaveClass('min-h-[64px]');
      expect(expanded).toHaveClass(rowHeight, 'ps-[16px]');
      expect(expanded.firstElementChild).toHaveClass(font);
      // Only the expanded title is announced while expanded.
      expect(row.querySelector('[aria-hidden]')).not.toBe(null);
      expect(expanded).not.toHaveAttribute('aria-hidden');
    },
  );

  it('sticks and changes colour when content scrolls under a pinned small bar', async () => {
    render(<TopAppBar title="Inbox" scrollBehavior="pinned" data-testid="bar" />);
    const bar = screen.getByTestId('bar');
    expect(bar).toHaveClass('sticky', 'top-(--m3-app-bar-offset)', 'z-(--md-sys-z-sticky)');
    await nextFrame();
    expect(bar.style.getPropertyValue('--m3-app-bar-scrolled')).toBe('0%');
    await scrollWindow(10);
    expect(bar).toHaveAttribute('data-scrolled', 'true');
    expect(bar.style.getPropertyValue('--m3-app-bar-scrolled')).toBe('100%');
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('0px');
  });

  it('fills a pinned two-row bar as a whole once content scrolls under it', async () => {
    render(<TopAppBar variant="medium" title="Inbox" scrollBehavior="pinned" data-testid="bar" />);
    const bar = screen.getByTestId('bar');
    const [row, expanded] = Array.from(bar.children) as [HTMLElement, HTMLElement];
    Object.defineProperty(expanded, 'offsetHeight', { configurable: true, value: 48 });
    // The whole bar fades its colour (the row is see-through), as a single row does.
    expect(bar).toHaveClass('[transition-property:background-color]');
    expect(row).toHaveClass('bg-transparent');
    await nextFrame();
    expect(bar.style.getPropertyValue('--m3-app-bar-scrolled')).toBe('0%');
    await scrollWindow(10);
    expect(bar).toHaveAttribute('data-scrolled', 'true');
    expect(bar.style.getPropertyValue('--m3-app-bar-scrolled')).toBe('100%');
    // It never collapses: the expanded title stays and is the one announced.
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('0px');
    expect(bar.style.getPropertyValue('--m3-app-bar-bottom-alpha')).toBe('1');
    expect(bar.style.getPropertyValue('--m3-app-bar-top-alpha')).toBe('0');
    expect(bar).not.toHaveAttribute('data-collapsed');
    expect(expanded).not.toHaveAttribute('aria-hidden');
  });

  it('renders the bottom slot as the last row of the bar', () => {
    render(
      <TopAppBar
        variant="medium"
        title="Inbox"
        bottom={<button type="button">Unread</button>}
        classNames={{ bottom: 'px-[8px]' }}
        data-testid="bar"
      />,
    );
    const bar = screen.getByTestId('bar');
    const last = bar.lastElementChild!;
    expect(last).toContainElement(screen.getByRole('button', { name: 'Unread' }));
    expect(last).toHaveClass('flex', 'px-[8px]');
  });

  it('turns see-through on scroll with scrolledColor="transparent"', async () => {
    render(
      <TopAppBar
        title="Inbox"
        scrollBehavior="pinned"
        scrolledColor="transparent"
        data-testid="bar"
      />,
    );
    const bar = screen.getByTestId('bar');
    expect(bar).toHaveClass('[--m3-app-bar-scrolled-color:transparent]');
    await scrollWindow(10);
    expect(bar.style.getPropertyValue('--m3-app-bar-scrolled')).toBe('100%');
  });

  it('hides an enter-always bar on scroll down and brings it back on any scroll up', async () => {
    render(<TopAppBar title="Inbox" scrollBehavior="enter-always" data-testid="bar" />);
    const bar = screen.getByTestId('bar');
    Object.defineProperty(bar, 'offsetHeight', { configurable: true, value: 64 });
    await scrollWindow(40);
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('-40px');
    await scrollWindow(400);
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('-64px');
    await scrollWindow(380);
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('-44px');
  });

  it('keeps an enter-always bar on screen under reduced motion', async () => {
    setMediaQueries({ '(prefers-reduced-motion)': true, '(prefers-reduced-motion: reduce)': true });
    // Motion keeps the preference it last heard; tell it the default is back afterwards.
    onTestFinished(() =>
      setMediaQueries({
        '(prefers-reduced-motion)': false,
        '(prefers-reduced-motion: reduce)': false,
      }),
    );
    render(<TopAppBar title="Inbox" scrollBehavior="enter-always" data-testid="bar" />);
    const bar = screen.getByTestId('bar');
    Object.defineProperty(bar, 'offsetHeight', { configurable: true, value: 64 });
    await scrollWindow(400);
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('0px');
    expect(bar.style.getPropertyValue('--m3-app-bar-scrolled')).toBe('100%');
  });

  it('takes a fully hidden bar out of the Tab order and brings it back when shown', async () => {
    render(
      <>
        <TopAppBar title="Inbox" actions={search} scrollBehavior="enter-always" data-testid="bar" />
        <button type="button">Content</button>
      </>,
    );
    const bar = screen.getByTestId('bar');
    Object.defineProperty(bar, 'offsetHeight', { configurable: true, value: 64 });
    await scrollWindow(40);
    expect(bar).not.toHaveAttribute('inert');
    await scrollWindow(400);
    expect(bar).toHaveAttribute('inert');
    // jsdom doesn't apply `inert`; the browser suite checks that Tab skips the bar.
    expect(screen.getByRole('button', { name: 'Search', hidden: true }).closest('[inert]')).toBe(
      bar,
    );
    await scrollWindow(390);
    expect(bar).not.toHaveAttribute('inert');
  });

  it('stays on screen while keyboard focus is in it, and comes back when focused', async () => {
    render(
      <TopAppBar title="Inbox" actions={search} scrollBehavior="enter-always" data-testid="bar" />,
    );
    const bar = screen.getByTestId('bar');
    Object.defineProperty(bar, 'offsetHeight', { configurable: true, value: 64 });
    await scrollWindow(40);
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('-40px');
    // Focusing the partly hidden bar shows it.
    await userEvent.tab();
    await nextFrame();
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('0px');
    await scrollWindow(400);
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('0px');
    expect(bar).not.toHaveAttribute('inert');
  });

  it('isn’t made inert while focus from a press is in it, so focus never drops', async () => {
    render(
      <>
        <TopAppBar title="Inbox" actions={search} scrollBehavior="enter-always" data-testid="bar" />
        <button type="button">Content</button>
      </>,
    );
    const bar = screen.getByTestId('bar');
    Object.defineProperty(bar, 'offsetHeight', { configurable: true, value: 64 });
    // Focus a pointer left (not `:focus-visible`): the bar still hides, but keeps the focus.
    // jsdom counts every focus as `:focus-visible`, so the pointer's is said not to be.
    const matches = Element.prototype.matches;
    const spy = vi.spyOn(Element.prototype, 'matches').mockImplementation(function (
      this: Element,
      selector: string,
    ) {
      return selector === ':focus-visible' ? false : matches.call(this, selector);
    });
    onTestFinished(() => spy.mockRestore());
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    await scrollWindow(400);
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('-64px');
    expect(bar).not.toHaveAttribute('inert');
    expect(screen.getByRole('button', { name: 'Search' })).toHaveFocus();
    // Once focus leaves, the hidden bar becomes inert, and not shown again.
    act(() => screen.getByRole('button', { name: 'Content' }).focus());
    await nextFrame();
    expect(bar).toHaveAttribute('inert');
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('-64px');
  });

  it('makes a small exit-until-collapsed bar inert once it has scrolled away', async () => {
    render(<TopAppBar title="Inbox" scrollBehavior="exit-until-collapsed" data-testid="bar" />);
    const bar = screen.getByTestId('bar');
    Object.defineProperty(bar, 'offsetHeight', { configurable: true, value: 64 });
    await scrollWindow(400);
    expect(bar).toHaveAttribute('inert');
    await scrollWindow(10);
    expect(bar).not.toHaveAttribute('inert');
  });

  it('renders once as it mounts at the top of the page', async () => {
    const onRender = vi.fn();
    render(
      <Profiler id="bar" onRender={onRender}>
        <TopAppBar title="Inbox" scrollBehavior="enter-always" />
      </Profiler>,
    );
    await nextFrame();
    expect(onRender).toHaveBeenCalledTimes(1);
  });

  it('follows a scroll container that mounts later, or is replaced by another', async () => {
    function Mail({ list }: { list?: string }) {
      const scrollRef = useRef<HTMLUListElement>(null);
      return (
        <>
          <TopAppBar
            title="Mail"
            scrollBehavior="enter-always"
            scrollRef={scrollRef}
            data-testid="bar"
          />
          {list && <ul key={list} aria-label={list} ref={scrollRef} />}
        </>
      );
    }
    const scrollList = async (name: string, y: number) => {
      const list = screen.getByRole('list', { name });
      list.scrollTop = y;
      fireEvent.scroll(list);
      await nextFrame();
    };
    const { rerender } = render(<Mail />);
    const bar = screen.getByTestId('bar');
    Object.defineProperty(bar, 'offsetHeight', { configurable: true, value: 64 });
    rerender(<Mail list="Inbox" />);
    await scrollList('Inbox', 200);
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('-64px');
    expect(bar).toHaveAttribute('data-scrolled', 'true');
    // Another list is at its top: the bar is back over it, with nothing scrolled under it.
    rerender(<Mail list="Sent" />);
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('0px');
    expect(bar).not.toHaveAttribute('data-scrolled');
    expect(bar).not.toHaveAttribute('inert');
    await scrollList('Sent', 40);
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('-40px');
  });

  it('collapses a two-row bar with the scroll and swaps the announced title', async () => {
    render(
      <TopAppBar
        variant="large"
        title="Inbox"
        scrollBehavior="exit-until-collapsed"
        data-testid="bar"
      />,
    );
    const bar = screen.getByTestId('bar');
    const [row, expanded] = Array.from(bar.children) as [HTMLElement, HTMLElement];
    Object.defineProperty(expanded, 'offsetHeight', { configurable: true, value: 56 });
    await scrollWindow(28);
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('-28px');
    // The expanded row is clipped where it has slid under the top row (Compose clips it to
    // the bar), so it never shows through a see-through one.
    expect(bar.style.getPropertyValue('--m3-app-bar-collapse')).toBe('28px');
    expect(expanded).toHaveClass('[clip-path:inset(var(--m3-app-bar-collapse,0px)_0_0_0)]');
    expect(Number(bar.style.getPropertyValue('--m3-app-bar-bottom-alpha'))).toBeCloseTo(0.5);
    expect(bar).toHaveAttribute('data-collapsed', 'true');
    expect(row.querySelector('[aria-hidden]')).toBe(null);
    expect(expanded).toHaveAttribute('aria-hidden', 'true');
    await scrollWindow(500);
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('-56px');
    // The collapsed top row is still on screen.
    expect(bar).not.toHaveAttribute('inert');
    expect(bar.style.getPropertyValue('--m3-app-bar-scrolled')).toBe('100%');
    expect(Number(bar.style.getPropertyValue('--m3-app-bar-top-alpha'))).toBeCloseTo(1);
    // Exit-until-collapsed stays collapsed until the content is back near the top.
    await scrollWindow(100);
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('-56px');
    await scrollWindow(0);
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('0px');
    expect(bar).not.toHaveAttribute('data-collapsed');
  });

  it('keeps an enter-always two-row bar small on scroll up until back at the top', async () => {
    render(
      <TopAppBar variant="medium" title="Inbox" scrollBehavior="enter-always" data-testid="bar" />,
    );
    const bar = screen.getByTestId('bar');
    const expanded = bar.children[1] as HTMLElement;
    Object.defineProperty(expanded, 'offsetHeight', { configurable: true, value: 48 });
    Object.defineProperty(bar, 'offsetHeight', { configurable: true, value: 112 });
    // Down: the expanded row collapses first, then the 64px top row hides.
    await scrollWindow(30);
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('-30px');
    await scrollWindow(80);
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('-80px');
    await scrollWindow(400);
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('-112px');
    expect(bar).toHaveAttribute('inert');
    // Up: the top row comes back, but the large title stays collapsed (M3).
    await scrollWindow(300);
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('-48px');
    expect(bar).not.toHaveAttribute('inert');
    expect(Number(bar.style.getPropertyValue('--m3-app-bar-top-alpha'))).toBeCloseTo(1);
    expect(bar).toHaveAttribute('data-collapsed', 'true');
    // Back near the top it expands with the scroll.
    await scrollWindow(24);
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('-24px');
    await scrollWindow(0);
    expect(bar.style.getPropertyValue('--m3-app-bar-offset')).toBe('0px');
  });

  it('wraps a long expanded title to two lines at most', () => {
    render(<TopAppBar variant="large" title="A very long title" data-testid="bar" />);
    expect(screen.getByTestId('bar').children[1]!.firstElementChild).toHaveClass('line-clamp-2');
  });

  it.each(['start', 'center'] as const)(
    'keeps a %s-aligned top-row title and subtitle to their column, ending in an ellipsis',
    (titleAlign) => {
      render(
        <TopAppBar
          variant="large"
          title="A very long title"
          subtitle="A long subtitle"
          titleAlign={titleAlign}
          data-testid="bar"
        />,
      );
      // An aligned flex item sizes to its one-line text unless it's held to the column.
      const column = screen.getByTestId('bar').firstElementChild!.children[0]!;
      for (const text of column.children) expect(text).toHaveClass('max-w-full', 'truncate');
    },
  );
});

describe('TopAppBar component tokens', () => {
  it('marks the root and lets consumer classes replace the token classes', () => {
    render(
      <TopAppBar
        title="Inbox"
        data-testid="bar"
        className="bg-tertiary"
        classNames={{ actions: 'text-primary' }}
        actions={<IconButton icon={<svg />} aria-label="Search" />}
      />,
    );
    const bar = screen.getByTestId('bar');
    expect(bar).toHaveAttribute('data-tokens', 'md-comp-app-bar');
    expect(bar).toHaveAttribute('data-variant', 'small');
    expect(bar).toHaveClass('bg-tertiary');
    expect(bar).not.toHaveClass('bg-[var(--_md-comp-app-bar-container-color-blend)]');
    const actions = screen.getByRole('button', { name: 'Search' }).parentElement!;
    expect(actions).toHaveClass('text-primary');
    expect(actions).not.toHaveClass('text-[color:var(--_md-comp-app-bar-trailing-icon-color)]');
    expect(screen.getByText('Inbox')).toHaveClass(
      'text-[color:var(--_md-comp-app-bar-title-color)]',
    );
  });
});

describe('TopAppBar classNames', () => {
  it('puts the title and subtitle text slots on both rows', () => {
    render(
      <TopAppBar
        variant="medium"
        title="Inbox"
        subtitle="All mail"
        classNames={{
          titleText: 'title-x',
          subtitleText: 'subtitle-x',
          expandedTitle: 'expanded-title-x',
          expandedSubtitle: 'expanded-subtitle-x',
        }}
      />,
    );
    const [topTitle, expandedTitle] = screen.getAllByText('Inbox');
    const [topSubtitle, expandedSubtitle] = screen.getAllByText('All mail');
    expect(topTitle).toHaveClass('title-x');
    expect(topSubtitle).toHaveClass('subtitle-x');
    expect(expandedTitle).toHaveClass('expanded-title-x');
    expect(expandedSubtitle).toHaveClass('expanded-subtitle-x');
  });
});
