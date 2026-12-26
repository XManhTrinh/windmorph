'use client';

import { getLocalTimeZone, parseDate, today, type CalendarDate } from '@internationalized/date';
import { useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { CalendarState, RangeCalendarState } from 'react-stately';
import { useIsHydrated } from '../../theme/use-is-hydrated';

/*
 * The clock, for what the calendars draw. A server's HTML can be opened on another day than it was
 * drawn on: a page built days ago, or a server in another time zone around midnight. React leaves an
 * attribute that differs as the server wrote it, so a day once marked as today stayed marked.
 */

/** The person's today; `null` on the server and in the render that takes up its HTML. */
export function useToday(): CalendarDate | null {
  return useIsHydrated() ? today(getLocalTimeZone()) : null;
}

const SERVED_ON = 'data-served-on';

/**
 * The day the server's HTML of the calendar with this id was drawn on, from that HTML. Two React
 * roots on a page share `useId`'s ids unless each has its `identifierPrefix`, which React asks for
 * there: without one, this may read the other root's calendar.
 */
function readServedDay(id: string): CalendarDate | null {
  if (typeof document === 'undefined') return null;
  const key = `${id} `;
  const served = document
    .querySelector(`[${SERVED_ON}^=${JSON.stringify(key)}]`)
    ?.getAttribute(SERVED_ON);
  return served ? parseDate(served.slice(key.length)) : null;
}

/**
 * The day a served calendar with no date opens on: the server's today, which its HTML tells the
 * render that takes it up (`servedOn`, on the element around the calendar), so both draw the same
 * month. `null` for a calendar with a date and for one the browser mounts, which opens on the
 * person's today by itself.
 */
export function useServedDay(hasDate: boolean) {
  const id = useId();
  const isHydrated = useIsHydrated();
  const [day] = useState(() =>
    isHydrated || hasDate ? null : (readServedDay(id) ?? today(getLocalTimeZone())),
  );
  const servedOn = !isHydrated && day ? { [SERVED_ON]: `${id} ${day.toString()}` } : undefined;
  return { day, servedOn };
}

/**
 * Turns a served calendar ({@link useServedDay}) to the person's today, its month and its Tab stop,
 * right after the render that takes up the HTML. Not once the app has given a date or the person has gone to another
 * day, or is on one of its days, whose focus the new month would drop.
 *
 * @returns How often it turned: 0, then 1.
 */
export function useTurnToToday(
  servedDay: CalendarDate | null,
  state: CalendarState | RangeCalendarState,
  calendarRef: RefObject<HTMLElement | null>,
): number {
  const isHydrated = useIsHydrated();
  const [turns, setTurns] = useState(0);
  // The served day within the limits.
  const [openedOn] = useState(state.focusedDate);
  const isPending = useRef(servedDay !== null);
  useLayoutEffect(() => {
    if (!isHydrated || !isPending.current) return;
    isPending.current = false;
    const focused = calendarRef.current?.ownerDocument.activeElement;
    const isOnDay =
      calendarRef.current?.contains(focused ?? null) && focused?.matches('[data-slot="day"]');
    const isChosen = state.value || ('anchorDate' in state && state.anchorDate);
    if (isChosen || isOnDay || state.focusedDate.compare(openedOn) !== 0) return;
    state.setFocusedDate(today(getLocalTimeZone()));
    setTurns(1);
  }, [isHydrated, calendarRef, state, openedOn]);
  return turns;
}
