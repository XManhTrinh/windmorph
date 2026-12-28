import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode, useLayoutEffect, useRef, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Button } from '../button/Button';
import { IconButton } from '../icon-button/IconButton';
import { preloadTooltip } from './lazy-tooltip';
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
  onOpenChange?: (open: boolean) => void;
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
    // The button's own tooltip loads on demand; loaded ahead, it opens on time.
    await preloadTooltip();
    render(
      <TooltipProvider openDelay={300} closeDelay={500}>
        <IconButton icon={<Icon />} aria-label="Search" />
      </TooltipProvider>,
    );
    const trigger = screen.getByRole('button', { name: 'Search' });
    hover(trigger);
    wait(250);
    expect(shown()).toBe(false);
    wait(100);
    expect(showing()).toEqual(['Search']);
    unhover(trigger);
    wait(450);
    expect(shown()).toBe(true);
    // Closed by 500ms, where the default would hold it 1.5s.
    wait(100);
    expect(shown()).toBe(false);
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

describe('A wait that ends early', () => {
  it('starts again when the pointer comes back before the tooltip has shown', () => {
    render(<Plain openDelay={300} />);
    const trigger = screen.getByRole('button', { name: 'Favourite' });
    // A pass over the trigger on the way elsewhere, twice: no tooltip has shown yet.
    hover(trigger);
    wait(100);
    unhover(trigger);
    wait(100);
    hover(trigger);
    wait(250);
    expect(shown()).toBe(false);
    wait(100);
    expect(shown()).toBe(true);
    // Left closed: a tooltip still open as its trigger unmounts would keep the next one from waiting.
    unhover(trigger);
    wait(1600);
    expect(shown()).toBe(false);
  });

  it('ends with its trigger: an unmounted one opens nothing', () => {
    const onOpenChange = vi.fn();
    const { unmount } = render(<Plain openDelay={300} onOpenChange={onOpenChange} />);
    hover(screen.getByRole('button', { name: 'Favourite' }));
    wait(100);
    unmount();
    wait(1000);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('leaves another trigger’s wait alone as one unmounts', () => {
    const page = (first: boolean) => (
      <TooltipProvider openDelay={300}>
        {first && <Plain key="first">First</Plain>}
        <TooltipTrigger key="second">
          <IconButton icon={<Icon />} aria-label="Share" tooltip={false} />
          <Tooltip>Second</Tooltip>
        </TooltipTrigger>
      </TooltipProvider>
    );
    const { rerender } = render(page(true));
    const first = screen.getByRole('button', { name: 'Favourite' });
    hover(first);
    wait(100);
    unhover(first);
    hover(screen.getByRole('button', { name: 'Share' }));
    wait(100);
    rerender(page(false));
    wait(250);
    expect(showing()).toEqual(['Second']);
  });
});

describe('A trigger that unmounts with its tooltip open', () => {
  const page = (first: boolean, onOpenChange?: (open: boolean) => void) => (
    <TooltipProvider openDelay={300} closeDelay={500}>
      {first && (
        <Plain key="first" onOpenChange={onOpenChange}>
          First
        </Plain>
      )}
      <TooltipTrigger key="second">
        <IconButton icon={<Icon />} aria-label="Share" tooltip={false} />
        <Tooltip>Second</Tooltip>
      </TooltipTrigger>
    </TooltipProvider>
  );

  it('lets the next tooltip wait openDelay once it has cooled down', () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(page(true, onOpenChange));
    hover(screen.getByRole('button', { name: 'Favourite' }));
    wait(300);
    expect(showing()).toEqual(['First']);
    // As a "Delete" button that leaves with its row: no pointer event says so.
    rerender(page(false));
    wait(1000);
    const second = screen.getByRole('button', { name: 'Share' });
    hover(second);
    wait(250);
    expect(shown()).toBe(false);
    wait(100);
    expect(showing()).toEqual(['Second']);
    // The app took it away itself: it isn't told.
    expect(onOpenChange.mock.calls).toEqual([[true]]);
    unhover(second);
  });

  it('leaves the tooltip that focus opened in the same moment, and its warm-up', () => {
    function Row({ first }: { first: boolean }) {
      const second = useRef<HTMLButtonElement>(null);
      useLayoutEffect(() => {
        if (!first) second.current?.focus();
      }, [first]);
      return (
        <TooltipProvider openDelay={300} closeDelay={500}>
          {first && <Plain key="first">First</Plain>}
          <TooltipTrigger key="second">
            <IconButton ref={second} icon={<Icon />} aria-label="Share" tooltip={false} />
            <Tooltip>Second</Tooltip>
          </TooltipTrigger>
          <TooltipTrigger key="third">
            <IconButton icon={<Icon />} aria-label="Print" tooltip={false} />
            <Tooltip>Third</Tooltip>
          </TooltipTrigger>
        </TooltipProvider>
      );
    }
    const { rerender } = render(<Row first />);
    hover(screen.getByRole('button', { name: 'Favourite' }));
    wait(300);
    fireEvent.keyDown(document.body, { key: 'Tab' });
    rerender(<Row first={false} />);
    wait(3000);
    expect(showing()).toEqual(['Second']);
    // With one still shown, the next opens at once.
    const third = screen.getByRole('button', { name: 'Print' });
    hover(third);
    wait(0);
    expect(showing()).toEqual(['Third']);
    unhover(third);
    act(() => screen.getByRole('button', { name: 'Share' }).blur());
  });

  it('stays open from the start under StrictMode, which mounts effects twice', () => {
    render(
      <StrictMode>
        <TooltipTrigger defaultOpen>
          <IconButton icon={<Icon />} aria-label="Favourite" tooltip={false} />
          <Tooltip>Add to favourites</Tooltip>
        </TooltipTrigger>
      </StrictMode>,
    );
    wait(1000);
    expect(shown()).toBe(true);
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

  it.each(['focus moving into it', 'a pointer coming over its trigger'])(
    'gives way to %s',
    (how) => {
      render(
        <RichTooltipTrigger>
          <IconButton icon={<Icon />} aria-label="Storage" tooltip={false} />
          <RichTooltip title="Storage" action={<Button variant="text">Learn more</Button>}>
            Your files take 4 GB.
          </RichTooltip>
        </RichTooltipTrigger>,
      );
      const trigger = screen.getByRole('button', { name: 'Storage' });
      fireEvent.pointerDown(trigger, { pointerType: 'touch', pointerId: 1, button: 0 });
      wait(500);
      fireEvent.pointerUp(window, { pointerType: 'touch', pointerId: 1 });
      wait(300);
      const action = screen.getByRole('button', { name: 'Learn more' });
      if (how.startsWith('focus')) act(() => action.focus());
      else hover(trigger);
      // Past the 1.5s after the finger lifted: it's held another way now.
      wait(3000);
      expect(shown()).toBe(true);
      if (how.startsWith('focus')) {
        expect(action).toHaveFocus();
        act(() => action.blur());
      } else unhover(trigger);
      wait(1600);
      expect(shown()).toBe(false);
    },
  );

  it('closes after the browser takes the touch over too, as for a scroll', () => {
    render(<Plain />);
    const trigger = screen.getByRole('button', { name: 'Favourite' });
    fireEvent.pointerDown(trigger, { pointerType: 'touch', pointerId: 1, button: 0 });
    wait(500);
    expect(shown()).toBe(true);
    fireEvent.pointerCancel(window, { pointerType: 'touch', pointerId: 1 });
    wait(1400);
    expect(shown()).toBe(true);
    wait(150);
    expect(shown()).toBe(false);
  });

  describe('its wait', () => {
    const touch = { pointerType: 'touch', pointerId: 1, button: 0 };
    const press = (trigger: Element) =>
      fireEvent.pointerDown(trigger, { ...touch, clientX: 10, clientY: 10 });

    // A swipe on an element the page drags itself: no `pointercancel`, no `click`.
    it('ends with the lift, though no click follows', () => {
      render(<Plain />);
      const trigger = screen.getByRole('button', { name: 'Favourite' });
      press(trigger);
      wait(100);
      fireEvent.pointerUp(trigger, { ...touch, clientX: 15, clientY: 10 });
      wait(1000);
      expect(shown()).toBe(false);
    });

    it('ends with a lift whose event a component stops', () => {
      const stop = (event: Event) => event.stopPropagation();
      render(<Plain />);
      const trigger = screen.getByRole('button', { name: 'Favourite' });
      trigger.addEventListener('pointerup', stop);
      press(trigger);
      fireEvent.pointerUp(trigger, touch);
      wait(1000);
      expect(shown()).toBe(false);
    });

    it('ends as the finger moves away, not as it trembles', () => {
      render(<Plain />);
      const trigger = screen.getByRole('button', { name: 'Favourite' });
      press(trigger);
      fireEvent.pointerMove(trigger, { ...touch, clientX: 24, clientY: 10 });
      wait(1000);
      expect(shown()).toBe(false);
      fireEvent.pointerUp(trigger, touch);
      press(trigger);
      fireEvent.pointerMove(trigger, { ...touch, clientX: 14, clientY: 13 });
      wait(500);
      expect(shown()).toBe(true);
      fireEvent.pointerUp(trigger, touch);
    });

    it('ends as the trigger leaves the page, so the next tooltip still waits its delay', () => {
      const { unmount } = render(<Plain />);
      press(screen.getByRole('button', { name: 'Favourite' }));
      unmount();
      wait(600);
      render(<Plain openDelay={300} />);
      hover(screen.getByRole('button', { name: 'Favourite' }));
      wait(200);
      expect(shown()).toBe(false);
      wait(150);
      expect(shown()).toBe(true);
    });

    it('goes on as another finger holds another trigger, or loses its touch to a scroll', () => {
      const onOpenChange = vi.fn();
      render(
        <>
          <Plain onOpenChange={onOpenChange} />
          <TooltipTrigger>
            <Button>Other</Button>
            <Tooltip>Another</Tooltip>
          </TooltipTrigger>
        </>,
      );
      const other = { pointerType: 'touch', pointerId: 2, button: 0 };
      fireEvent.pointerDown(screen.getByRole('button', { name: 'Other' }), other);
      wait(200);
      press(screen.getByRole('button', { name: 'Favourite' }));
      // The other hold is reached now, and sends its own trigger a `pointercancel`.
      wait(350);
      fireEvent.pointerCancel(document.body, other);
      expect(onOpenChange).not.toHaveBeenCalled();
      wait(200);
      expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true);
    });

    it('goes on, and so does the hold, whatever another finger does', () => {
      render(<Plain />);
      const trigger = screen.getByRole('button', { name: 'Favourite' });
      const other = { pointerType: 'touch', pointerId: 2, clientX: 300, clientY: 300 };
      press(trigger);
      fireEvent.pointerMove(document.body, other);
      fireEvent.pointerUp(document.body, other);
      wait(500);
      expect(shown()).toBe(true);
      fireEvent.pointerUp(document.body, other);
      wait(2000);
      expect(shown()).toBe(true);
      fireEvent.pointerUp(trigger, touch);
      wait(1600);
      expect(shown()).toBe(false);
    });
  });

  it('keeps the hold’s click and context menu from doing anything, and leaves the next tap’s', () => {
    render(<Plain />);
    const trigger = screen.getByRole('button', { name: 'Favourite' });
    fireEvent.pointerDown(trigger, { pointerType: 'touch', pointerId: 1, button: 0 });
    wait(500);
    // `fireEvent` is false for an event whose default was prevented.
    expect(fireEvent.contextMenu(trigger)).toBe(false);
    fireEvent.pointerUp(window, { pointerType: 'touch', pointerId: 1 });
    expect(fireEvent.click(trigger)).toBe(false);
    wait(200);
    expect(fireEvent.contextMenu(trigger)).toBe(true);
    expect(fireEvent.click(trigger)).toBe(true);
    expect(trigger.style.userSelect).toBe('');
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
