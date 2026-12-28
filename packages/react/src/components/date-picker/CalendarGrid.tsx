'use client';

import {
  endOfMonth,
  getLocalTimeZone,
  isSameDay,
  isSameMonth,
  startOfWeek,
  type CalendarDate,
} from '@internationalized/date';
import { useRef } from 'react';
import {
  mergeProps,
  useCalendarCell,
  useCalendarGrid,
  useDateFormatter,
  useLocale,
} from 'react-aria';
import type { CalendarState, RangeCalendarState } from 'react-stately';
import { usePageDateFormatter } from '../../primitives/use-page-date-formatter';
import { useM3Interaction } from '../../primitives/use-m3-interaction';
import type { datePickerStyles } from './date-picker-styles';
import { useToday } from './use-today';

type AnyCalendarState = CalendarState | RangeCalendarState;

const isRangeState = (state: AnyCalendarState): state is RangeCalendarState =>
  'highlightedRange' in state;

/**
 * The month grid of a date or date range picker (React Aria `useCalendarGrid`). Weekdays
 * are column headers named by their full name, which a hover shows too (M3: "the tooltip
 * is available on hover"). `month` draws one month of a multi-month list: days of other
 * months are left out, and the weekday row is for assistive technology only.
 */
export function CalendarGrid({
  state,
  styles,
  month,
  classNames,
}: {
  state: AnyCalendarState;
  styles: ReturnType<typeof datePickerStyles>;
  month?: CalendarDate;
  /** Consumer classes for the weekday headers and the days. */
  classNames?:
    | { weekday?: string | undefined; day?: string | undefined; rangeBand?: string | undefined }
    | undefined;
}) {
  const { locale } = useLocale();
  const start = month ?? state.visibleRange.start;
  const { gridProps, weekDays } = useCalendarGrid(
    month
      ? { startDate: month, endDate: endOfMonth(month), weekdayStyle: 'narrow' }
      : { weekdayStyle: 'narrow' },
    state,
  );
  // The weekdays in the page's locale, as the headline and menus: React Aria's are in its own,
  // which in a region laid out the other way is the locale in another script.
  const narrowWeekday = usePageDateFormatter({ weekday: 'narrow' });
  const longWeekday = usePageDateFormatter({ weekday: 'long' });
  const firstDay = startOfWeek(start, locale);
  const today = useToday();
  // Compose always lays out six weeks, so the picker keeps its height between months.
  return (
    <table {...gridProps} className={styles.grid()}>
      <thead className={month ? 'sr-only' : undefined}>
        <tr>
          {weekDays.map((_, index) => {
            const day = firstDay.add({ days: index }).toDate(getLocalTimeZone());
            const name = longWeekday.format(day);
            return (
              <th
                key={index}
                scope="col"
                abbr={name}
                title={name}
                className={styles.weekday({ class: classNames?.weekday })}
              >
                {narrowWeekday.format(day)}
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: 6 }, (_, weekIndex) => (
          <tr key={weekIndex}>
            {state
              .getDatesInWeek(weekIndex, start)
              .map((date, index) =>
                date && (!month || isSameMonth(date, month)) ? (
                  <CalendarCell
                    key={index}
                    state={state}
                    date={date}
                    styles={styles}
                    shownMonth={start}
                    today={today}
                    className={classNames?.day}
                    rangeBandClassName={classNames?.rangeBand}
                  />
                ) : (
                  <td key={index} aria-hidden="true" className={styles.cell()} />
                ),
              )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function CalendarCell({
  state,
  date,
  styles,
  shownMonth,
  today,
  className,
  rangeBandClassName,
}: {
  state: AnyCalendarState;
  date: CalendarDate;
  styles: ReturnType<typeof datePickerStyles>;
  shownMonth: CalendarDate;
  /** `null` while the person's own isn't known (the server's HTML). */
  today: CalendarDate | null;
  className: string | undefined;
  /** Classes for a cell the range band spans. */
  rangeBandClassName: string | undefined;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const {
    cellProps,
    buttonProps,
    isSelected,
    isOutsideVisibleRange,
    isDisabled,
    isUnavailable,
    isPressed,
  } = useCalendarCell({ date }, state, ref);
  // The day in the page's digits, as React Aria writes it (its calendar, the state's time zone):
  // React Aria's own `formattedDate` is in its locale, which in a region laid out the other way
  // takes the new script's digits (`ar-Latn-EG` writes an Arabic page's days in Latin ones).
  const dayFormat = usePageDateFormatter({
    day: 'numeric',
    timeZone: state.timeZone,
    calendar: date.calendar.identifier,
  });
  // The day's name holds the date as the page writes it, so it contains the day shown (WCAG
  // 2.5.3). React Aria's wording around it ("Today", "selected", the range) stays: its date,
  // written with the same options in its own locale, is swapped for the page's.
  const nameOptions: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    era: date.calendar.identifier === 'gregory' && date.era === 'BC' ? 'short' : undefined,
    timeZone: state.timeZone,
  };
  const ariaName = useDateFormatter(nameOptions);
  const pageName = usePageDateFormatter(nameOptions);
  const native = date.toDate(state.timeZone);
  const ariaDate = ariaName.format(native);
  const label = buttonProps['aria-label'];
  // The last copy: a range's ends are named "<the range>, <the day>", and the range can hold the
  // same words.
  const at = label?.lastIndexOf(ariaDate) ?? -1;
  // While today isn't known, the date alone: React Aria's name may say "Today" of another day.
  const name = !today
    ? pageName.format(native)
    : label && at >= 0
      ? label.slice(0, at) + pageName.format(native) + label.slice(at + ariaDate.length)
      : label;
  // Only the day part, as React Aria shows it: a whole formatted day is "4日" in Japanese.
  const day = dayFormat.formatToParts(native).find((part) => part.type === 'day')?.value;
  // Days of the months around this one (the docked picker shows them) can't be chosen.
  const isOutside = isOutsideVisibleRange || !isSameMonth(date, shownMonth);
  const disabled = isDisabled || isUnavailable;
  // React Aria disables every neighbouring month's day, since none can be picked from this
  // month: whether the day itself can't be chosen (the calendar disabled, before `min`, after
  // `max`, `isDateUnavailable`) is asked here, so those look disabled there too.
  const unavailable = state.isDisabled || state.isInvalid(date) || isUnavailable;
  const { interactionProps, dataAttributes } = useM3Interaction(
    { isDisabled: disabled || isOutside, isPressed },
    ref,
  );

  // Range: the ends are filled circles; the days between sit on the band.
  let range: 'start' | 'middle' | 'end' | undefined;
  let filled = isSelected;
  if (isRangeState(state) && state.highlightedRange && isSelected && !isOutside) {
    const { start, end } = state.highlightedRange;
    const isStart = isSameDay(date, start);
    const isEnd = isSameDay(date, end);
    filled = isStart || isEnd;
    range = isStart && isEnd ? undefined : isStart ? 'start' : isEnd ? 'end' : 'middle';
  }

  return (
    <td
      {...cellProps}
      data-slot="cell"
      data-range={range}
      className={styles.cell({ class: range ? rangeBandClassName : undefined })}
    >
      <div
        {...mergeProps(buttonProps, interactionProps)}
        aria-label={name}
        {...dataAttributes}
        ref={ref}
        data-slot="day"
        data-selected={(filled && !isOutside) || undefined}
        data-in-range={range === 'middle' || undefined}
        data-today={(today && isSameDay(date, today) && !isOutside) || undefined}
        data-disabled={disabled || undefined}
        data-outside={isOutside || undefined}
        data-unavailable={unavailable || undefined}
        className={styles.day({ class: className })}
      >
        {day}
      </div>
    </td>
  );
}
