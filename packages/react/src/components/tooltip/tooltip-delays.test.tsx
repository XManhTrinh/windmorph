import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IconButton } from '../icon-button/IconButton';
import { RichTooltip, RichTooltipTrigger, Tooltip, TooltipTrigger } from './Tooltip';
import { TooltipProvider } from './TooltipProvider';

/*
 * The delays a `TooltipProvider` sets (docs/plans/tooltip-delays.md). React Aria keeps its
 * warm-up (the next tooltip opens at once after one has shown) in module state, so each test
 * lets the cool-down run out before it ends: the next one starts cold.
 */

const Icon = () => <svg viewBox="0 0 24 24" />;

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  // Past React Aria's cool-down and any exit, so no tooltip is warm for the next test.
  act(() => vi.advanceTimersByTime(5000));
  vi.useRealTimers();
});

const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
/** React Aria counts a hover only once a pointer move has set the interaction modality. */
function hover(element: Element) {
  fireEvent.pointerMove(document.body, { pointerType: 'mouse' });
  fireEvent.pointerEnter(element, { pointerType: 'mouse' });
}
const unhover = (element: Element) => fireEvent.pointerLeave(element, { pointerType: 'mouse' });
const user = {
  hover: async (element: Element) => hover(element),
  unhover: async (element: Element) => unhover(element),
};
const tooltip = () => screen.queryByRole('tooltip');
/** The texts of the tooltips shown, not on their way out. */
const showing = () =>
  screen
    .queryAllByRole('tooltip')
    .filter((element) => !element.closest('[data-exiting]'))
    .map((element) => element.textContent);
/** A tooltip is shown, and not on its way out. */
const shown = () => showing().length > 0;

function Plain({
  children,
  ...props
}: {
  children?: ReactNode;
  openDelay?: number;
  closeDelay?: number;
  delay?: number;
}) {
  return (
    <TooltipTrigger {...props}>
      <IconButton icon={<Icon />} aria-label="Favourite" tooltip={false} />
      <Tooltip>{children ?? 'Add to favourites'}</Tooltip>
    </TooltipTrigger>
  );
}

describe('TooltipProvider', () => {
  it('sets the open and close delays of the tooltips below it', async () => {
    render(
      <TooltipProvider openDelay={300} closeDelay={500}>
        <Plain />
      </TooltipProvider>,
    );
    const trigger = screen.getByRole('button', { name: 'Favourite' });
    await hover(trigger);
    await wait(250);
    expect(shown()).toBe(false);
    await wait(100);
    expect(shown()).toBe(true);
    await user.unhover(trigger);
    await wait(450);
    expect(shown()).toBe(true);
    await wait(100);
    expect(shown()).toBe(false);
  });

  it('reaches the tooltips the components draw themselves: an icon button’s label', async () => {
    vi.useRealTimers();
    render(
      <TooltipProvider openDelay={300} closeDelay={500}>
        <IconButton icon={<Icon />} aria-label="Search" />
      </TooltipProvider>,
    );
    const trigger = screen.getByRole('button', { name: 'Search' });
    fireEvent.pointerMove(document.body);
    await userEvent.hover(trigger);
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(tooltip()).toBeNull();
    expect(await screen.findByRole('tooltip', {}, { timeout: 1000 })).toHaveTextContent('Search');
    await userEvent.unhover(trigger);
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(shown()).toBe(true);
    // Closed by 500ms, where the default would hold it 1.5s.
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(shown()).toBe(false);
    vi.useFakeTimers();
  });

  it('sets a transient rich tooltip’s delays too', async () => {
    render(
      <TooltipProvider openDelay={300} closeDelay={500}>
        <RichTooltipTrigger>
          <IconButton icon={<Icon />} aria-label="Storage" tooltip={false} />
          <RichTooltip title="Storage">Your files take 4 GB.</RichTooltip>
        </RichTooltipTrigger>
      </TooltipProvider>,
    );
    const trigger = screen.getByRole('button', { name: 'Storage' });
    await hover(trigger);
    await wait(250);
    expect(shown()).toBe(false);
    await wait(100);
    expect(shown()).toBe(true);
    await user.unhover(trigger);
    await wait(450);
    expect(shown()).toBe(true);
    await wait(100);
    expect(shown()).toBe(false);
  });

  it('loses to a trigger’s own openDelay and closeDelay, and to the deprecated delay', async () => {
    const { unmount } = render(
      <TooltipProvider openDelay={300} closeDelay={500}>
        <Plain openDelay={0} closeDelay={1500} />
      </TooltipProvider>,
    );
    const trigger = screen.getByRole('button', { name: 'Favourite' });
    await hover(trigger);
    await wait(0);
    expect(shown()).toBe(true);
    await user.unhover(trigger);
    await wait(1400);
    expect(shown()).toBe(true);
    await wait(200);
    expect(shown()).toBe(false);
    unmount();
    await wait(5000);

    render(
      <TooltipProvider openDelay={300}>
        <Plain delay={0} />
      </TooltipProvider>,
    );
    await hover(screen.getByRole('button', { name: 'Favourite' }));
    await wait(0);
    expect(shown()).toBe(true);
  });

  it('takes each value from the nearest provider that sets it', async () => {
    render(
      <TooltipProvider openDelay={300} closeDelay={500}>
        <TooltipProvider openDelay={100}>
          <Plain />
        </TooltipProvider>
      </TooltipProvider>,
    );
    const trigger = screen.getByRole('button', { name: 'Favourite' });
    await hover(trigger);
    await wait(100);
    expect(shown()).toBe(true);
    await user.unhover(trigger);
    await wait(450);
    expect(shown()).toBe(true);
    await wait(100);
    expect(shown()).toBe(false);
  });

  it('opens the next tooltip at once once one has shown, and waits again after the cool-down', async () => {
    render(
      <TooltipProvider openDelay={300} closeDelay={500}>
        <Plain>First</Plain>
        <TooltipTrigger>
          <IconButton icon={<Icon />} aria-label="Share" tooltip={false} />
          <Tooltip>Second</Tooltip>
        </TooltipTrigger>
      </TooltipProvider>,
    );
    const first = screen.getByRole('button', { name: 'Favourite' });
    const second = screen.getByRole('button', { name: 'Share' });
    await hover(first);
    await wait(300);
    expect(showing()).toEqual(['First']);
    await user.unhover(first);
    await hover(second);
    // No 300ms this time: the second opens at once, in place of the first.
    await wait(0);
    expect(showing()).toEqual(['Second']);
    await user.unhover(second);
    // Past the cool-down (500ms after the close), the first hover waits again.
    await wait(1500);
    await hover(first);
    await wait(150);
    expect(shown()).toBe(false);
    await wait(200);
    expect(shown()).toBe(true);
  });

  it('opens at once on keyboard focus, and Escape closes at once', async () => {
    render(
      <TooltipProvider openDelay={300} closeDelay={500}>
        <Plain />
      </TooltipProvider>,
    );
    const trigger = screen.getByRole('button', { name: 'Favourite' });
    // A keyboard focus: a key first, so focus counts as visible.
    fireEvent.keyDown(document.body, { key: 'Tab' });
    act(() => trigger.focus());
    expect(trigger).toHaveFocus();
    await wait(0);
    expect(shown()).toBe(true);
    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(shown()).toBe(false);
  });
});

describe('Leaving by pointer', () => {
  it('waits at least 100ms, so the pointer can move onto the tooltip, which stays', async () => {
    render(
      <TooltipProvider closeDelay={0}>
        <Plain />
      </TooltipProvider>,
    );
    const trigger = screen.getByRole('button', { name: 'Favourite' });
    await hover(trigger);
    await wait(0);
    expect(shown()).toBe(true);
    await user.unhover(trigger);
    // 0 is read as 100: still there 50ms on, while the pointer crosses the gap.
    await wait(50);
    expect(shown()).toBe(true);
    await user.hover(screen.getByRole('tooltip'));
    await wait(2000);
    expect(shown()).toBe(true);
    // Leaving the tooltip, it waits the same 100ms.
    await user.unhover(screen.getByRole('tooltip'));
    await wait(50);
    expect(shown()).toBe(true);
    await wait(100);
    expect(shown()).toBe(false);
  });

  it('reads a trigger’s own closeDelay of 0 as 100 too', async () => {
    render(<Plain closeDelay={0} />);
    const trigger = screen.getByRole('button', { name: 'Favourite' });
    await hover(trigger);
    await wait(0);
    await user.unhover(trigger);
    await wait(50);
    expect(shown()).toBe(true);
    await wait(100);
    expect(shown()).toBe(false);
  });
});

describe('The touch long press', () => {
  it('keeps its 1500ms after the finger lifts with an app-wide closeDelay of 500', async () => {
    render(
      <TooltipProvider openDelay={300} closeDelay={500}>
        <Plain />
      </TooltipProvider>,
    );
    const trigger = screen.getByRole('button', { name: 'Favourite' });
    fireEvent.pointerDown(trigger, { pointerType: 'touch', pointerId: 1, button: 0 });
    await wait(500);
    expect(shown()).toBe(true);
    fireEvent.pointerUp(window, { pointerType: 'touch', pointerId: 1 });
    await wait(1400);
    expect(shown()).toBe(true);
    await wait(150);
    expect(shown()).toBe(false);
  });

  it('keeps it with a trigger’s own short closeDelay too', async () => {
    render(<Plain closeDelay={100} />);
    const trigger = screen.getByRole('button', { name: 'Favourite' });
    fireEvent.pointerDown(trigger, { pointerType: 'touch', pointerId: 1, button: 0 });
    await wait(500);
    fireEvent.pointerUp(window, { pointerType: 'touch', pointerId: 1 });
    await wait(1400);
    expect(shown()).toBe(true);
    await wait(150);
    expect(shown()).toBe(false);
  });
});
