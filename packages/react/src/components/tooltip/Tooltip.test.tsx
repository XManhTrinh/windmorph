import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../../test/axe';
import { Overlay } from '../../primitives/Overlay';
import { Autocomplete } from '../autocomplete/Autocomplete';
import { Button } from '../button/Button';
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../dialog/Dialog';
import { IconButton } from '../icon-button/IconButton';
import { SearchField } from '../search/SearchField';
import { AutocompleteItem } from '../select/option-list';
import { BottomSheet } from '../sheet/BottomSheet';
import { SheetTrigger } from '../sheet/SheetTrigger';
import { SideSheet } from '../sheet/SideSheet';
import {
  RichTooltip,
  RichTooltipTrigger,
  Tooltip,
  TooltipPlacementContext,
  TooltipTrigger,
} from './Tooltip';

const Icon = () => <svg viewBox="0 0 24 24" />;

/**
 * React Aria counts a hover only once a pointer move has set the interaction modality;
 * user-event's hover fires pointerenter before any move.
 */
async function hover(element: Element) {
  fireEvent.pointerMove(document.body);
  await userEvent.hover(element);
}

const gone = (role: string) =>
  waitFor(() => expect(screen.queryByRole(role)).toBeNull(), { timeout: 1500 });

describe('Tooltip', () => {
  function Favourite(props: { caret?: boolean; closeDelay?: number }) {
    return (
      <TooltipTrigger closeDelay={props.closeDelay ?? 0}>
        <IconButton icon={<Icon />} aria-label="Favourite" />
        <Tooltip caret={props.caret}>Add to favourites</Tooltip>
      </TooltipTrigger>
    );
  }

  it('stays 1.5s after the pointer leaves', () => {
    vi.useFakeTimers();
    try {
      render(
        <TooltipTrigger>
          <IconButton icon={<Icon />} aria-label="Favourite" />
          <Tooltip>Add to favourites</Tooltip>
        </TooltipTrigger>,
      );
      const trigger = screen.getByRole('button', { name: 'Favourite' });
      fireEvent.pointerMove(document.body);
      fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
      expect(screen.getByRole('tooltip')).toBeInTheDocument();
      fireEvent.pointerLeave(trigger, { pointerType: 'mouse' });
      act(() => vi.advanceTimersByTime(1400));
      expect(screen.getByRole('tooltip')).not.toHaveAttribute('data-exiting');
      act(() => vi.advanceTimersByTime(200));
      act(() => vi.advanceTimersByTime(1000));
      expect(screen.queryByRole('tooltip')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('opens on a touch long press without pressing the button, closing 1.5s after release', () => {
    vi.useFakeTimers();
    try {
      const onPress = vi.fn();
      render(
        <TooltipTrigger>
          <IconButton icon={<Icon />} aria-label="Favourite" onPress={onPress} />
          <Tooltip>Add to favourites</Tooltip>
        </TooltipTrigger>,
      );
      const trigger = screen.getByRole('button', { name: 'Favourite' });
      fireEvent.pointerDown(trigger, { pointerType: 'touch', pointerId: 1, button: 0 });
      act(() => vi.advanceTimersByTime(500));
      expect(screen.getByRole('tooltip')).toHaveTextContent('Add to favourites');
      fireEvent.pointerUp(window, { pointerType: 'touch', pointerId: 1 });
      act(() => vi.advanceTimersByTime(1400));
      expect(screen.getByRole('tooltip')).toBeInTheDocument();
      // Then the exit transition (or its fallback) runs.
      act(() => vi.advanceTimersByTime(200));
      act(() => vi.advanceTimersByTime(1000));
      expect(screen.queryByRole('tooltip')).toBeNull();
      expect(onPress).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows on hover and describes its trigger', async () => {
    const { container } = render(<Favourite />);
    const trigger = screen.getByRole('button', { name: 'Favourite' });
    await hover(trigger);
    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip).toHaveTextContent('Add to favourites');
    expect(trigger).toHaveAttribute('aria-describedby', tooltip.id);
    expect(tooltip).toHaveAttribute('data-tokens', 'md-comp-plain-tooltip');
    expect(tooltip).toHaveClass(
      'bg-[var(--_md-comp-plain-tooltip-container-color)]',
      'text-[color:var(--_md-comp-plain-tooltip-supporting-text-color)]',
      'text-body-small',
      'rounded-[var(--_md-comp-plain-tooltip-container-shape)]',
      'px-[8px]',
      'py-[4px]',
      'w-max',
      'max-w-[200px]',
      'starting:opacity-0',
    );
    // It expands along one axis from the anchor's side instead of scaling.
    expect(tooltip.className).toContain(
      'data-[placement=top]:starting:[clip-path:inset(100%_-16px_-16px_-16px)]',
    );
    expect(tooltip.className).not.toMatch(/scale/);
    expect(await axeViolations(container)).toEqual([]);
    await userEvent.unhover(trigger);
    await gone('tooltip');
  });

  it('shows on keyboard focus and hides on Escape', async () => {
    render(<Favourite />);
    await userEvent.tab();
    expect(await screen.findByRole('tooltip')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await gone('tooltip');
  });

  it('draws a caret', async () => {
    render(<Favourite caret />);
    await hover(screen.getByRole('button'));
    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip.querySelector('[aria-hidden="true"]')).toHaveClass(
      'border-t-[color:var(--_md-comp-plain-tooltip-container-color)]',
    );
  });

  // The core's names (2026-10-16), not React Aria's `isOpen` and `isDisabled`.
  it('is controlled by open and onOpenChange, and disabled never shows it', async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <TooltipTrigger open={false} onOpenChange={onOpenChange}>
        <IconButton icon={<Icon />} aria-label="Favourite" />
        <Tooltip>Add to favourites</Tooltip>
      </TooltipTrigger>,
    );
    await hover(screen.getByRole('button', { name: 'Favourite' }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByRole('tooltip')).toBeNull();
    rerender(
      <TooltipTrigger open onOpenChange={onOpenChange}>
        <IconButton icon={<Icon />} aria-label="Favourite" />
        <Tooltip>Add to favourites</Tooltip>
      </TooltipTrigger>,
    );
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Add to favourites');
    rerender(
      <TooltipTrigger disabled closeDelay={0}>
        <IconButton icon={<Icon />} aria-label="Favourite" />
        <Tooltip>Add to favourites</Tooltip>
      </TooltipTrigger>,
    );
    await gone('tooltip');
    await hover(screen.getByRole('button', { name: 'Favourite' }));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('shows a rich tooltip while open is true', async () => {
    render(
      <RichTooltipTrigger persistent open>
        <Button>Details</Button>
        <RichTooltip title="Shared">Visible to your team</RichTooltip>
      </RichTooltipTrigger>,
    );
    expect(await screen.findByRole('dialog')).toHaveTextContent('Visible to your team');
  });

  it('lets consumer panel classes replace the token classes', async () => {
    render(
      <TooltipTrigger defaultOpen>
        <IconButton icon={<svg />} aria-label="Favourite" />
        <Tooltip classNames={{ panel: 'bg-primary text-on-primary rounded-corner-small' }}>
          Add
        </Tooltip>
      </TooltipTrigger>,
    );
    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip).toHaveClass('bg-primary', 'text-on-primary', 'rounded-corner-small');
    expect(tooltip).not.toHaveClass(
      'bg-[var(--_md-comp-plain-tooltip-container-color)]',
      'text-[color:var(--_md-comp-plain-tooltip-supporting-text-color)]',
      'rounded-[var(--_md-comp-plain-tooltip-container-shape)]',
    );
  });

  it('puts className on the placed outermost element; the surface keeps its size', async () => {
    render(
      <>
        <TooltipTrigger defaultOpen>
          <IconButton icon={<svg />} aria-label="Favourite" />
          <Tooltip className="fixed right-4 bottom-4">Add</Tooltip>
        </TooltipTrigger>
        <RichTooltipTrigger defaultOpen persistent>
          <Button>Info</Button>
          <RichTooltip title="Grouped tabs" className="static w-full">
            Tabs stay together.
          </RichTooltip>
        </RichTooltipTrigger>
      </>,
    );
    const plain = await screen.findByRole('tooltip');
    const rich = screen.getByRole('dialog', { name: 'Grouped tabs' });
    for (const [panel, layout] of [
      [plain, ['fixed', 'right-4', 'bottom-4']],
      [rich, ['static', 'w-full']],
    ] as const) {
      const positioner = panel.parentElement!;
      expect(positioner).toHaveClass(...layout);
      // React Aria places the outermost element; the surface has no inset of its own.
      expect(positioner.style.position).toBe('absolute');
      expect(panel).not.toHaveClass(...layout);
      expect(panel).toHaveClass('relative', 'w-max');
      expect(panel.style.position).toBe('');
    }
  });

  it('takes its default placement from TooltipPlacementContext; its own placement wins', async () => {
    render(
      <TooltipPlacementContext value="bottom">
        <TooltipTrigger defaultOpen>
          <IconButton icon={<Icon />} aria-label="Edit" tooltip={false} />
          <Tooltip>Edit message</Tooltip>
        </TooltipTrigger>
        <TooltipTrigger defaultOpen placement="right">
          <IconButton icon={<Icon />} aria-label="Share" tooltip={false} />
          <Tooltip>Share message</Tooltip>
        </TooltipTrigger>
      </TooltipPlacementContext>,
    );
    expect(screen.getByText('Edit message')).toHaveAttribute('data-placement', 'bottom');
    expect(screen.getByText('Share message')).toHaveAttribute('data-placement', 'right');
  });

  it('opens above its button again in an overlay opened from an app bar', () => {
    render(
      <TooltipPlacementContext value="bottom">
        {/* A dialog opened from an action of the bar: in the bar's React tree, and so in
            its context, though it is not in the bar. */}
        <Overlay>
          <TooltipTrigger defaultOpen>
            <IconButton icon={<Icon />} aria-label="Close" tooltip={false} />
            <Tooltip>Close the dialog</Tooltip>
          </TooltipTrigger>
        </Overlay>
      </TooltipPlacementContext>,
    );
    expect(screen.getByText('Close the dialog')).toHaveAttribute('data-placement', 'top');
  });

  it.each([
    [
      'TooltipTrigger',
      (trigger: ReactNode) => (
        <TooltipTrigger>
          {trigger}
          <Tooltip>Crop and rotate</Tooltip>
        </TooltipTrigger>
      ),
    ],
    [
      'RichTooltipTrigger',
      (trigger: ReactNode) => (
        <RichTooltipTrigger>
          {trigger}
          <RichTooltip title="Crop">Crop and rotate</RichTooltip>
        </RichTooltipTrigger>
      ),
    ],
  ])(
    "leaves an overlay opened from inside a %s its icon buttons' own tooltips",
    async (_, withTooltip) => {
      // The dialog is in the tooltip trigger's React tree, though not in the trigger: its
      // Close button took the trigger's tooltip for its own and showed none.
      render(
        withTooltip(
          <DialogTrigger defaultOpen>
            <IconButton icon={<Icon />} aria-label="Crop photo" />
            <Dialog fullScreen="always">
              <DialogHeader>Crop photo</DialogHeader>
              <DialogContent>Photo</DialogContent>
            </Dialog>
          </DialogTrigger>,
        ),
      );
      await hover(screen.getByRole('button', { name: 'Close' }));
      expect(await screen.findByRole('tooltip')).toHaveTextContent('Close');
    },
  );

  it('requires a trigger', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Tooltip>Lost</Tooltip>)).toThrow(/inside a TooltipTrigger/);
  });
});

describe('RichTooltip', () => {
  function Rich() {
    return (
      <RichTooltipTrigger persistent>
        <Button variant="text">What’s this?</Button>
        <RichTooltip title="Grouped tabs" action={<Button variant="text">Learn more</Button>}>
          Tabs from the same site stay together.
        </RichTooltip>
      </RichTooltipTrigger>
    );
  }

  it('opens on press as a non-modal popover named by its subhead', async () => {
    render(<Rich />);
    const trigger = screen.getByRole('button', { name: 'What’s this?' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(trigger);
    const dialog = await screen.findByRole('dialog', { name: 'Grouped tabs' });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(dialog).toHaveAttribute('data-tokens', 'md-comp-rich-tooltip');
    expect(dialog).toHaveClass(
      'bg-[var(--_md-comp-rich-tooltip-container-color)]',
      'shadow-[shadow:var(--_md-comp-rich-tooltip-container-elevation)]',
      'rounded-[var(--_md-comp-rich-tooltip-container-shape)]',
      'text-[color:var(--_md-comp-rich-tooltip-supporting-text-color)]',
      'w-max',
      'max-w-[min(320px,100vw_-_16px)]',
      'px-[16px]',
    );
    expect(screen.getByText('Grouped tabs')).toHaveClass(
      'text-title-small',
      'pt-[13px]',
      'text-[color:var(--_md-comp-rich-tooltip-subhead-color)]',
    );
    expect(screen.getByText('Grouped tabs')).toHaveAttribute('data-slot', 'subhead');
    expect(screen.getByText('Tabs from the same site stay together.')).toHaveClass(
      'text-body-medium',
      'pt-[9px]',
      'pb-[16px]',
    );
    expect(screen.getByRole('button', { name: 'Learn more' }).parentElement).toHaveClass(
      'min-h-[36px]',
      'pb-[8px]',
    );
    await userEvent.keyboard('{Escape}');
    await gone('dialog');
  });

  it('disabled: the trigger opens nothing, transient or persistent', async () => {
    const onPress = vi.fn();
    const { rerender } = render(
      <RichTooltipTrigger disabled>
        <Button variant="text">What’s this?</Button>
        <RichTooltip title="Grouped tabs">Tabs from the same site stay together.</RichTooltip>
      </RichTooltipTrigger>,
    );
    const trigger = screen.getByRole('button', { name: 'What’s this?' });
    await hover(trigger);
    await userEvent.tab();
    expect(trigger).toHaveFocus();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
    rerender(
      <RichTooltipTrigger persistent disabled>
        <Button variant="text" onPress={onPress}>
          What’s this?
        </Button>
        <RichTooltip title="Grouped tabs">Tabs from the same site stay together.</RichTooltip>
      </RichTooltipTrigger>,
    );
    const plain = screen.getByRole('button', { name: 'What’s this?' });
    expect(plain).not.toHaveAttribute('aria-expanded');
    await userEvent.click(plain);
    expect(onPress).toHaveBeenCalledOnce();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('leaves focus on its trigger, as a non-modal dialog the trigger controls', async () => {
    const { container } = render(<Rich />);
    const trigger = screen.getByRole('button', { name: 'What’s this?' });
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    const dialog = await screen.findByRole('dialog', { name: 'Grouped tabs' });
    expect(trigger).toHaveFocus();
    expect(dialog).not.toHaveAttribute('aria-modal');
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).toHaveAttribute('aria-controls', dialog.id);
    expect(await axeViolations(container)).toEqual([]);
  });

  it('is next in the Tab order after its trigger, both ways, without trapping focus', async () => {
    render(
      <>
        <button type="button">Before</button>
        <RichTooltipTrigger persistent defaultOpen>
          <Button variant="text">What’s this?</Button>
          <RichTooltip
            title="Grouped tabs"
            action={
              <>
                <a href="#help">Help</a>
                <Button variant="text">Got it</Button>
              </>
            }
          >
            Tabs from the same site stay together.
          </RichTooltip>
        </RichTooltipTrigger>
        <button type="button">After</button>
      </>,
    );
    const focused = () => document.activeElement?.textContent;
    await screen.findByRole('dialog');
    // Shift+Tab from what follows the trigger enters the tooltip from its end.
    act(() => screen.getByRole('button', { name: 'After' }).focus());
    await userEvent.tab({ shift: true });
    expect(focused()).toBe('Got it');
    await userEvent.tab({ shift: true });
    expect(focused()).toBe('Help');
    await userEvent.tab({ shift: true });
    expect(focused()).toBe('What’s this?');
    // And forwards: trigger, link, button, then on to the page, which closes it (focus moved
    // to another element).
    await userEvent.tab();
    expect(focused()).toBe('Help');
    await userEvent.tab();
    expect(focused()).toBe('Got it');
    await userEvent.tab();
    expect(focused()).toBe('After');
    await gone('dialog');
  });

  it('closes as Shift+Tab from its trigger goes to what comes before', async () => {
    render(
      <>
        <button type="button">Before</button>
        <RichTooltipTrigger persistent defaultOpen>
          <Button variant="text">What’s this?</Button>
          <RichTooltip title="Grouped tabs" action={<Button variant="text">Got it</Button>}>
            Tabs from the same site stay together.
          </RichTooltip>
        </RichTooltipTrigger>
      </>,
    );
    await screen.findByRole('dialog');
    act(() => screen.getByRole('button', { name: 'What’s this?' }).focus());
    await userEvent.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus();
    await gone('dialog');
  });

  // Tab from the tooltip left the dialog for the page's body when nothing followed the trigger,
  // and went one control too far when something did (2026-12-26). Key events alone: the test
  // library's own Tab goes round the page, which hides the first.
  describe('in a modal dialog', () => {
    const inDialog = async (before: string[], after: string[]) => {
      render(
        <>
          <button type="button">Behind</button>
          <Dialog defaultOpen aria-label="Settings">
            {before.map((name) => (
              <Button key={name}>{name}</Button>
            ))}
            <RichTooltipTrigger persistent defaultOpen>
              <Button variant="text">What’s this?</Button>
              <RichTooltip title="Grouped tabs" action={<Button variant="text">Got it</Button>}>
                Tabs from the same site stay together.
              </RichTooltip>
            </RichTooltipTrigger>
            {after.map((name) => (
              <Button key={name}>{name}</Button>
            ))}
          </Dialog>
          <button type="button">Behind too</button>
        </>,
      );
      await screen.findByRole('dialog', { name: 'Grouped tabs' });
    };
    const focus = (name: string) => act(() => screen.getByRole('button', { name }).focus());
    const tooltip = () => screen.queryByRole('dialog', { name: 'Grouped tabs' });
    /** Presses Tab where focus is: whether the page took it over, and where focus went. */
    const tab = (shiftKey = false) => {
      const taken = !fireEvent.keyDown(document.activeElement!, { key: 'Tab', shiftKey });
      return [taken, document.activeElement?.textContent];
    };

    it.each([
      ['its last control', ['First', 'Second'], [], 'First'],
      ['its only control', [], [], 'What’s this?'],
      ['between others', ['First'], ['Next', 'Last'], 'Next'],
    ])('goes on inside it, both ways, with its trigger %s', async (_, before, after, next) => {
      await inDialog(before, after);
      // Backwards first: leaving the tooltip forwards closes it.
      focus(next);
      expect(tab(true)).toEqual([true, 'Got it']);
      expect(tab(true)).toEqual([true, 'What’s this?']);
      expect(tab()).toEqual([true, 'Got it']);
      expect(tab()).toEqual([true, next]);
      // Leaving closes it, as on a page; the trigger it goes back to when alone doesn't.
      if (next === 'What’s this?') expect(tooltip()).not.toHaveAttribute('data-exiting');
      else await waitFor(() => expect(tooltip()).toBeNull(), { timeout: 1500 });
    });

    it('closes as focus leaves its trigger for another control, so Escape is the dialog’s again', async () => {
      await inDialog(['First'], ['Next']);
      focus('What’s this?');
      // To the tooltip and back, or to another window, isn't leaving.
      focus('Got it');
      focus('What’s this?');
      fireEvent.focusOut(document.activeElement!, { relatedTarget: null });
      expect(tooltip()).not.toHaveAttribute('data-exiting');
      focus('First');
      await waitFor(() => expect(tooltip()).toBeNull(), { timeout: 1500 });
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull(), {
        timeout: 1500,
      });
    });

    it('closes on Escape from elsewhere in the dialog, leaving focus there', async () => {
      await inDialog(['First'], []);
      focus('First');
      // An input method's cancels its word.
      fireEvent.keyDown(document.activeElement!, { key: 'Escape', isComposing: true });
      expect(tooltip()).not.toHaveAttribute('data-exiting');
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(tooltip()).toBeNull(), { timeout: 1500 });
      expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
      expect(screen.getByRole('alertdialog', { name: 'Settings' })).toBeInTheDocument();
    });

    it('leaves Escape to a combobox whose list is open, then closes on the next', async () => {
      render(
        <Dialog defaultOpen aria-label="Settings">
          <Autocomplete label="City">
            <AutocompleteItem key="ldn">London</AutocompleteItem>
          </Autocomplete>
          <RichTooltipTrigger persistent defaultOpen>
            <Button variant="text">What’s this?</Button>
            <RichTooltip title="Grouped tabs">Tabs from the same site stay together.</RichTooltip>
          </RichTooltipTrigger>
        </Dialog>,
      );
      await screen.findByRole('dialog', { name: 'Grouped tabs' });
      const input = screen.getByRole('combobox', { name: /City/ });
      act(() => input.focus());
      await userEvent.keyboard('{ArrowDown}');
      expect(input).toHaveAttribute('aria-expanded', 'true');
      await userEvent.keyboard('{Escape}');
      expect(input).toHaveAttribute('aria-expanded', 'false');
      expect(tooltip()).not.toBeNull();
      expect(tooltip()).not.toHaveAttribute('data-exiting');
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(tooltip()).toBeNull(), { timeout: 1500 });
      expect(screen.getByRole('alertdialog', { name: 'Settings' })).toBeInTheDocument();
    });
  });

  it('leaves Tab to the browser at the end of a page, and of a sheet that is not modal', async () => {
    const rich = (
      <RichTooltipTrigger persistent defaultOpen>
        <Button variant="text">What’s this?</Button>
        <RichTooltip title="Grouped tabs" action={<Button variant="text">Got it</Button>}>
          Tabs from the same site stay together.
        </RichTooltip>
      </RichTooltipTrigger>
    );
    const { rerender } = render(
      <>
        <button type="button">Before</button>
        {rich}
      </>,
    );
    await screen.findByRole('dialog', { name: 'Grouped tabs' });
    act(() => screen.getByRole('button', { name: 'Got it' }).focus());
    expect(fireEvent.keyDown(document.activeElement!, { key: 'Tab' })).toBe(true);
    expect(screen.getByRole('button', { name: 'Got it' })).toHaveFocus();
    rerender(
      <>
        <button type="button">Before</button>
        <SideSheet variant="standard" defaultOpen aria-label="Details">
          {rich}
        </SideSheet>
      </>,
    );
    await screen.findByRole('dialog', { name: 'Grouped tabs' });
    act(() => screen.getByRole('button', { name: 'Got it' }).focus());
    expect(fireEvent.keyDown(document.activeElement!, { key: 'Tab' })).toBe(true);
    expect(screen.getByRole('button', { name: 'Got it' })).toHaveFocus();
  });

  it('closes on Escape from its trigger or from inside, with focus on the trigger', async () => {
    render(<Rich />);
    const trigger = screen.getByRole('button', { name: 'What’s this?' });
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await screen.findByRole('dialog');
    await userEvent.keyboard('{Escape}');
    await gone('dialog');
    expect(trigger).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await screen.findByRole('dialog');
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Learn more' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await gone('dialog');
    expect(trigger).toHaveFocus();
  });

  // The document's listener closed it before the field heard the key (2026-12-26).
  it('leaves Escape inside to the field that has a use for it, then closes, not the dialog', async () => {
    const onChange = vi.fn();
    render(
      <Dialog defaultOpen aria-label="Settings">
        <RichTooltipTrigger persistent defaultOpen>
          <Button variant="text">Filter</Button>
          <RichTooltip title="Filters">
            <SearchField aria-label="Search" defaultValue="Lon" onChange={onChange} />
            <Autocomplete label="City">
              <AutocompleteItem key="ldn">London</AutocompleteItem>
            </Autocomplete>
          </RichTooltip>
        </RichTooltipTrigger>
      </Dialog>,
    );
    const tooltip = await screen.findByRole('dialog', { name: 'Filters' });
    act(() => screen.getByRole('searchbox', { name: 'Search' }).focus());
    await userEvent.keyboard('{Escape}');
    expect(onChange).toHaveBeenCalledExactlyOnceWith('');
    expect(tooltip).not.toHaveAttribute('data-exiting');
    const city = screen.getByRole('combobox', { name: /City/ });
    act(() => city.focus());
    await userEvent.keyboard('{ArrowDown}');
    expect(city).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Escape}');
    expect(city).toHaveAttribute('aria-expanded', 'false');
    expect(tooltip).not.toHaveAttribute('data-exiting');
    await userEvent.keyboard('{Escape}');
    await gone('dialog');
    expect(screen.getByRole('button', { name: 'Filter' })).toHaveFocus();
    expect(screen.getByRole('alertdialog', { name: 'Settings' })).toBeInTheDocument();
  });

  it('closes on a press outside', async () => {
    render(
      <>
        <button type="button">Elsewhere</button>
        <Rich />
      </>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'What’s this?' }));
    await screen.findByRole('dialog');
    await userEvent.click(screen.getByRole('button', { name: 'Elsewhere' }));
    await gone('dialog');
  });

  it('closes on a press on empty space, where focus does not move', async () => {
    render(
      <>
        <p>Plain text</p>
        <Rich />
      </>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'What’s this?' }));
    await screen.findByRole('dialog');
    await userEvent.click(screen.getByText('Plain text'));
    await gone('dialog');
  });

  it('stays open on a press inside it, and a press on its trigger closes it', async () => {
    render(<Rich />);
    const trigger = screen.getByRole('button', { name: 'What’s this?' });
    await userEvent.click(trigger);
    await userEvent.click(await screen.findByText('Tabs from the same site stay together.'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await userEvent.click(trigger);
    await gone('dialog');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('pads 12px above and 8px below without a subhead or action', async () => {
    render(
      <RichTooltipTrigger persistent defaultOpen>
        <Button>Info</Button>
        <RichTooltip aria-label="Info">Just text</RichTooltip>
      </RichTooltipTrigger>,
    );
    expect(await screen.findByRole('dialog', { name: 'Info' })).toHaveClass(
      'pt-[12px]',
      'pb-[8px]',
    );
  });

  it('is transient by default: a tooltip on hover, below and to the end of its trigger', async () => {
    const { container } = render(
      <RichTooltipTrigger closeDelay={0}>
        <Button variant="text">What’s this?</Button>
        <RichTooltip title="Grouped tabs">Tabs from the same site stay together.</RichTooltip>
      </RichTooltipTrigger>,
    );
    const trigger = screen.getByRole('button', { name: 'What’s this?' });
    expect(trigger).not.toHaveAttribute('aria-expanded');
    await hover(trigger);
    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip).toHaveTextContent('Grouped tabs');
    expect(trigger).toHaveAttribute('aria-describedby', tooltip.id);
    // `bottom start` is below the anchor.
    expect(tooltip).toHaveAttribute('data-placement', 'bottom');
    expect(await axeViolations(container)).toEqual([]);
    await userEvent.unhover(trigger);
    await gone('tooltip');
  });

  it('keeps a transient tooltip open while focus is inside it', async () => {
    render(
      <RichTooltipTrigger closeDelay={0}>
        <Button variant="text">What’s this?</Button>
        <RichTooltip title="Grouped tabs" action={<Button variant="text">Learn more</Button>}>
          Tabs from the same site stay together.
        </RichTooltip>
      </RichTooltipTrigger>,
    );
    await userEvent.tab();
    await screen.findByRole('tooltip');
    const action = screen.getByRole('button', { name: 'Learn more' });
    vi.useFakeTimers();
    try {
      act(() => action.focus());
      act(() => vi.advanceTimersByTime(5000));
      expect(screen.getByRole('tooltip')).not.toHaveAttribute('data-exiting');
      act(() => action.blur());
      act(() => vi.advanceTimersByTime(200));
      // Then its exit, which starts once React has rendered it closing.
      act(() => vi.advanceTimersByTime(1000));
      expect(screen.queryByRole('tooltip')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});

/** Whether the element, or any ancestor, is hidden from assistive technology. */
const hiddenFromAT = (element: Element) => element.closest('[aria-hidden="true"], [inert]') != null;

describe('tooltips inside a modal', () => {
  function Favourite() {
    return (
      <TooltipTrigger closeDelay={0}>
        <IconButton icon={<Icon />} aria-label="Favourite" />
        <Tooltip>Add to favourites</Tooltip>
      </TooltipTrigger>
    );
  }

  it('stay visible to assistive technology in a Dialog, which still traps focus', async () => {
    const { baseElement } = render(
      <DialogTrigger>
        <Button>Open</Button>
        <Dialog>
          {({ close }) => (
            <>
              <DialogTitle>Photo</DialogTitle>
              <DialogActions>
                <Favourite />
                <Button variant="text" onPress={close}>
                  Done
                </Button>
              </DialogActions>
            </>
          )}
        </Dialog>
      </DialogTrigger>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Photo' });
    const trigger = screen.getByRole('button', { name: 'Favourite' });
    await hover(trigger);
    const tooltip = await screen.findByRole('tooltip');
    expect(dialog).not.toContainElement(tooltip);
    expect(hiddenFromAT(tooltip)).toBe(false);
    expect(trigger).toHaveAttribute('aria-describedby', tooltip.id);
    // Content outside the modal is still hidden.
    expect(hiddenFromAT(screen.getByRole('button', { name: 'Open', hidden: true }))).toBe(true);
    expect(await axeViolations(baseElement)).toEqual([]);

    // Focus stays inside the dialog, wrapping from its last control to its first.
    await userEvent.unhover(trigger);
    await gone('tooltip');
    screen.getByRole('button', { name: 'Done' }).focus();
    await userEvent.tab();
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    await userEvent.tab();
    expect(dialog).toContainElement(document.activeElement as HTMLElement);

    // Keyboard focus shows the tooltip, still visible; Escape hides it, then closes the dialog.
    trigger.focus();
    await userEvent.tab({ shift: true });
    await userEvent.tab();
    const focusTooltip = await screen.findByRole('tooltip');
    expect(hiddenFromAT(focusTooltip)).toBe(false);
    await userEvent.keyboard('{Escape}');
    await gone('tooltip');
    expect(screen.getByRole('alertdialog', { name: 'Photo' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull(), { timeout: 1500 });
  });

  it('stay visible to assistive technology in a modal BottomSheet', async () => {
    const { baseElement } = render(
      <SheetTrigger>
        <Button>Share</Button>
        <BottomSheet aria-label="Share options">
          <Favourite />
        </BottomSheet>
      </SheetTrigger>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Share' }));
    const sheet = screen.getByRole('dialog', { name: 'Share options' });
    const trigger = screen.getByRole('button', { name: 'Favourite' });
    await hover(trigger);
    const tooltip = await screen.findByRole('tooltip');
    expect(sheet).not.toContainElement(tooltip);
    expect(hiddenFromAT(tooltip)).toBe(false);
    expect(trigger).toHaveAttribute('aria-describedby', tooltip.id);
    expect(await axeViolations(baseElement)).toEqual([]);
  });

  it('keep a RichTooltip visible and reachable in a Dialog', async () => {
    const { baseElement } = render(
      <DialogTrigger>
        <Button>Open</Button>
        <Dialog>
          <DialogTitle>Settings</DialogTitle>
          <DialogActions>
            <RichTooltipTrigger persistent>
              <Button variant="text">What’s this?</Button>
              <RichTooltip title="Grouped tabs" action={<Button variant="text">Learn more</Button>}>
                Tabs from the same site stay together.
              </RichTooltip>
            </RichTooltipTrigger>
          </DialogActions>
        </Dialog>
      </DialogTrigger>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    await userEvent.click(screen.getByRole('button', { name: 'What’s this?' }));
    const rich = await screen.findByRole('dialog', { name: 'Grouped tabs' });
    expect(hiddenFromAT(rich)).toBe(false);
    expect(await axeViolations(baseElement)).toEqual([]);
    // A press inside the rich tooltip neither closes it nor the dialog under it.
    await userEvent.click(screen.getByText('Tabs from the same site stay together.'));
    expect(screen.getByRole('dialog', { name: 'Grouped tabs' })).toBeInTheDocument();
    expect(screen.getByRole('alertdialog', { name: 'Settings' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Grouped tabs' })).toBeNull(), {
      timeout: 1500,
    });
    expect(screen.getByRole('alertdialog', { name: 'Settings' })).toBeInTheDocument();
  });
});
