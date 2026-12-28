'use client';

import type { CalendarDate } from '@internationalized/date';
import {
  useLayoutEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { mergeProps, useLocale } from 'react-aria';
import type { CalendarState, RangeCalendarState } from 'react-stately';
import { hasModifier } from '../../utils/has-modifier';
import { useM3Interaction } from '../../primitives/use-m3-interaction';
import { IconButton } from '../icon-button/IconButton';
import { LazyTooltip } from '../tooltip/lazy-tooltip';
import { TooltipTrigger } from '../tooltip/tooltip-trigger';

/* Behaviour shared by the modal date pickers and the docked one. */

/** A day can be chosen: inside the range and not turned away. */
export const isSelectable = (state: CalendarState | RangeCalendarState, date: CalendarDate) =>
  !state.isCellDisabled(date) && !state.isCellUnavailable(date);

/**
 * Keys the M3 date picker keyboard table adds to React Aria's grid: Enter closes and
 * saves (once a range has both ends), Shift+M moves to the month menu and Shift+Y to the
 * year menu. Runs in the capture phase, before the grid sees the key.
 *
 * The Enter that saves picks the focused day here, on key down, and goes no further (the
 * one that starts a range is left to the grid). A day of the grid picks on key up (React
 * Aria: "always select on press up"), which comes after the dialog has saved: Enter held as
 * long as a person holds a key saved the day picked before, not the one it was pressed on
 * (2026-11-14; a test's key is up within 2ms, so none saw it).
 */
export function usePickerKeys(
  state: CalendarState | RangeCalendarState,
  {
    onConfirm,
    onMonthMenu,
    onYearMenu,
  }: { onConfirm?: (() => void) | undefined; onMonthMenu: () => void; onYearMenu: () => void },
) {
  return (event: KeyboardEvent<HTMLElement>) => {
    const inGrid = (event.target as Element).closest('[role="grid"]') !== null;
    if (event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const key = event.key.toLowerCase();
      if (key === 'm' || key === 'y') {
        event.preventDefault();
        event.stopPropagation();
        if (key === 'm') onMonthMenu();
        else onYearMenu();
        return;
      }
    }
    if (event.key !== 'Enter' || !inGrid || !onConfirm) return;
    if (!isSelectable(state, state.focusedDate)) return;
    // A range is done when this Enter picks its second end.
    if ('anchorDate' in state && !state.anchorDate) return;
    event.preventDefault();
    event.stopPropagation();
    state.selectFocusedDate();
    onConfirm();
  };
}

/**
 * Pages months with a horizontal swipe (M3: "To navigate across months, swipe
 * horizontally"), mirrored in right-to-left layouts, and slides each new month in from
 * the side it comes from. The pointer is read in the capture phase: a day's press handling
 * (React Aria's) stops its pointer events, so a swipe that started on a day never reached the
 * area (2026-12-19). A swipe takes the touch over, as the browser does for a scroll: its end is a
 * `pointercancel`, not a `pointerup`, so nothing below it or at its ends is pressed or held. Else
 * React Aria clicks a button wide enough for the swipe to end on it, whose tooltip counts on to a
 * long press nobody makes, opens, and ends the press under way by then; and it ends an open range
 * on the day where the finger lifts (2026-12-25). One finger pages: two zoom the page. `paused`
 * while the area shows something else.
 * A month turned to with `turns` (a served calendar's, to the person's today) doesn't slide in.
 */
export function useMonthSwipe(
  state: CalendarState | RangeCalendarState,
  paused = false,
  turns = 0,
) {
  const { direction } = useLocale();
  const start = state.visibleRange.start;
  const [shown, setShown] = useState<{
    month: CalendarDate;
    direction: 'next' | 'previous' | undefined;
    turns: number;
  }>({ month: start, direction: undefined, turns });
  if (shown.month.compare(start) !== 0) {
    const direction = start.compare(shown.month) > 0 ? 'next' : 'previous';
    setShown({ month: start, direction: turns === shown.turns ? direction : undefined, turns });
  } else if (turns !== shown.turns) {
    // Turned within the month shown: the next month still slides in.
    setShown({ ...shown, turns });
  }
  const origin = useRef<{ x: number; y: number; id: number } | null>(null);
  const swipeProps: HTMLAttributes<HTMLElement> = {
    onPointerDownCapture: (event: PointerEvent<HTMLElement>) => {
      origin.current =
        paused || event.pointerType === 'mouse' || !event.isPrimary
          ? null
          : { x: event.clientX, y: event.clientY, id: event.pointerId };
    },
    onPointerUpCapture: (event: PointerEvent<HTMLElement>) => {
      const from = origin.current;
      origin.current = null;
      if (!from || from.id !== event.pointerId) return;
      const dx = event.clientX - from.x;
      const dy = event.clientY - from.y;
      if (Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      // A range being dragged out over the days, not a swipe.
      if ('isDragging' in state && state.isDragging) return;
      event.stopPropagation();
      event.target.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true }));
      const forward = dx < 0 !== (direction === 'rtl');
      if (forward && !state.isNextVisibleRangeInvalid()) state.focusNextPage();
      if (!forward && !state.isPreviousVisibleRangeInvalid()) state.focusPreviousPage();
    },
    onPointerCancelCapture: () => {
      origin.current = null;
    },
  };
  return { swipeProps, slideKey: start.toString(), slideDirection: shown.direction };
}

/** How far a finger travels sideways before it counts as a swipe. */
const SWIPE_DISTANCE = 48;

/** An icon button with a plain tooltip naming its keyboard shortcut (M3 date picker accessibility). */
export function ShortcutIconButton({
  icon,
  label,
  tooltip,
  onPress,
  disabled,
}: {
  icon: ReactElement;
  label: string;
  tooltip: string;
  onPress: () => void;
  disabled?: boolean | undefined;
}) {
  return (
    <TooltipTrigger>
      <IconButton
        variant="standard"
        // Calendars aren't dense (M3 gives pickers no density), so neither are their buttons.
        density={0}
        icon={icon}
        aria-label={label}
        onPress={onPress}
        disabled={disabled}
      />
      <LazyTooltip>{tooltip}</LazyTooltip>
    </TooltipTrigger>
  );
}

/**
 * Moves focus between a roving group's enabled options with the arrow keys (left and
 * right mirrored in right-to-left layouts), skipping disabled ones. With Alt, Control or
 * Command the arrows are the browser's.
 */
export function moveFocus(event: KeyboardEvent<HTMLElement>, steps: Record<string, number>) {
  const step = steps[event.key];
  if (step === undefined || hasModifier(event)) return;
  event.preventDefault();
  const options = [...(event.currentTarget.parentElement?.children ?? [])] as HTMLElement[];
  const index = options.indexOf(event.currentTarget);
  const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
  const horizontal = event.key === 'ArrowLeft' || event.key === 'ArrowRight';
  const delta = rtl && horizontal ? -step : step;
  for (let i = index + delta; i >= 0 && i < options.length; i += delta) {
    if (!options[i]!.hasAttribute('data-disabled')) {
      options[i]!.focus();
      return;
    }
  }
}

/**
 * Opens a year or month list on its Tab stop: scrolled to the middle and, opened from the
 * keyboard, focused. Only as it opens (or is asked for again from the keyboard), so a render of
 * the app's leaves the person where they went since.
 */
export function useOpenOnTabStop(autoFocus: boolean, open = true) {
  const listRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!open) return;
    const option = listRef.current?.querySelector<HTMLElement>('[role="radio"][tabindex="0"]');
    option?.scrollIntoView?.({ block: 'center' });
    if (autoFocus) option?.focus({ preventScroll: true });
  }, [autoFocus, open]);
  return listRef;
}

/**
 * The year a year list opens on: the calendar's or, when the list doesn't hold it, the nearest
 * one that can be picked, so the list always has a Tab stop.
 */
export function openingYear(
  year: number,
  [first, last]: [number, number],
  min: CalendarDate | undefined,
  max: CalendarDate | undefined,
) {
  if (year >= first && year <= last) return year;
  const allowed = Math.min(Math.max(year, min?.year ?? year), max?.year ?? Infinity);
  return Math.min(Math.max(allowed, first), last);
}

/**
 * One option of a year or month list: a radio in a roving group, with M3 state layers,
 * disabled (still focusable, announced as unavailable) outside the allowed dates.
 */
export function ChoiceButton({
  selected,
  tabStop = selected,
  disabled,
  steps,
  onPick,
  className,
  children,
  'data-current': current,
}: {
  selected: boolean;
  /** The option Tab reaches: the selected one, unless the list holds none. */
  tabStop?: boolean;
  disabled: boolean;
  /** Arrow keys and how many options each moves. */
  steps: Record<string, number>;
  onPick: () => void;
  className: string;
  children: ReactNode;
  'data-current'?: true | undefined;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const { interactionProps, dataAttributes } = useM3Interaction(
    { isDisabled: disabled, onPress: onPick },
    ref,
  );
  return (
    <button
      {...mergeProps(interactionProps, {
        onKeyDown: (event: KeyboardEvent<HTMLElement>) => moveFocus(event, steps),
      })}
      {...dataAttributes}
      ref={ref}
      type="button"
      role="radio"
      aria-checked={selected}
      aria-disabled={disabled || undefined}
      tabIndex={tabStop ? 0 : -1}
      data-selected={selected || undefined}
      data-current={current}
      data-disabled={disabled || undefined}
      className={className}
    >
      {children}
    </button>
  );
}
