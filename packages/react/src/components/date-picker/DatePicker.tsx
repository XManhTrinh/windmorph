'use client';

import {
  CalendarDate,
  getLocalTimeZone,
  maxDate,
  minDate,
  startOfWeek,
  toCalendarDate,
  type DateValue,
} from '@internationalized/date';
import {
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  type TransitionEvent,
} from 'react';
import {
  mergeProps,
  mergeRefs,
  useCalendar,
  useLocale,
  useRangeCalendar,
  type AriaButtonProps,
} from 'react-aria';
import {
  useCalendarState,
  useRangeCalendarState,
  type CalendarState,
  type RangeCalendarState,
} from 'react-stately';
import { useControlledState } from 'react-stately/useControlledState';
import { NO_DEFAULT_LABELS, useLabels } from '../labels/use-labels';
import { DomDirectionLocale } from '../../primitives/DomDirectionLocale';
import { usePageDateFormatter } from '../../primitives/use-page-date-formatter';
import { usePageNumberFormatter } from '../../primitives/use-page-number-formatter';
import { useSizeTransform } from './use-size-transform';
import { useViewExit } from './use-view-exit';
import { usePresence } from '../../primitives/use-presence';
import { cn } from '../../utils/cn';
import { mergeDataTokens } from '../../utils/merge-data-tokens';
import {
  splitRootProps,
  type DescriptionAria,
  type WrapperRootDOMProps,
} from '../../utils/root-props';
import { useAppChanges } from '../../utils/use-app-changes';
import { useInvalidChange } from '../../utils/use-invalid-change';
import { Button } from '../button/Button';
import { IconButton } from '../icon-button/IconButton';
import { LazyTooltip } from '../tooltip/lazy-tooltip';
import { TooltipTrigger } from '../tooltip/tooltip-trigger';
import { CalendarGrid } from './CalendarGrid';
import {
  ChoiceButton,
  openingYear,
  ShortcutIconButton,
  useMonthSwipe,
  useOpenOnTabStop,
  usePickerKeys,
} from './calendar-parts';
import type { Density } from '../../tokens/density';
import {
  DateInput,
  type DateInputHandle,
  type DateInputLabels,
  type DateInvalidReason,
} from './DateInput';
import type { DateOrder } from './date-format';
import { datePickerStyles } from './date-picker-styles';
import { useServedDay, useToday, useTurnToToday } from './use-today';
import { createGregorianCalendar, GregorianLocale, toGregorian } from './gregorian';
import { ClearDateContext, PickerDialogContext } from './picker-dialog-context';
import {
  ArrowDropDownIcon,
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EditIcon,
} from './picker-icons';

/** The picker's labels, for localisation. */
export interface DatePickerLabels extends DateInputLabels {
  /** The header's title in calendar mode. @default "Select date", or "Select dates" for a range */
  title: string;
  /**
   * The title in text input mode (the M3 modal date input's "Enter date").
   * @default "Enter date", or "Enter dates" for a range
   */
  inputTitle: string;
  /** Headline when nothing is selected. @default "Selected date" / "Start date – End date" */
  noSelection: string;
  /** The previous month button. @default "Previous month" */
  previousMonth: string;
  /** The next month button. @default "Next month" */
  nextMonth: string;
  /** Tooltip of the previous-month button, naming its shortcut. @default "Previous month (Page Up)" */
  previousMonthTooltip: string;
  /** Tooltip of the next-month button, naming its shortcut. @default "Next month (Page Down)" */
  nextMonthTooltip: string;
  /** The month and year button while the days show. @default "Switch to selecting a year" */
  showYears: string;
  /** The month and year button while the years show. @default "Switch to selecting a day" */
  showDays: string;
  /** Tooltip of the month and year button, naming its shortcut. @default "Choose a year (Shift+Y)" */
  yearsTooltip: string;
  /** Name of the year list. @default "Year" */
  yearList: string;
  /** The mode toggle in calendar mode. @default "Switch to text input mode" */
  inputMode: string;
  /** The mode toggle in text input mode. @default "Switch to calendar input mode" */
  calendarMode: string;
  /** Label of the input mode's field. @default "Date" */
  dateLabel: string;
  /** Label of a range's start field in input mode. @default "Start date" */
  startDateLabel: string;
  /**
   * Label of a range's end field in input mode, and the headline's end while a range is
   * being picked ("Mar 20 – End date"). @default "End date"
   */
  endDateLabel: string;
}

export interface DatePickerClassNames {
  /** The picker's root; `className` is merged here too. */
  root?: string;
  /** The header: title, headline and mode toggle. */
  header?: string;
  /** The header's title ("Select date"). */
  title?: string;
  /** The header's headline: the chosen date or range. */
  headline?: string;
  /** The calendar or the text input below the header. */
  body?: string;
  /** The weekday names above the days. */
  weekday?: string;
  /** Each day of the calendar. */
  day?: string;
  /** Each year of the year list. */
  year?: string;
  /** The month and year button above the days, which shows the year list. */
  yearButton?: string;
  /** Each month's subhead in the range picker's scrolling month list. */
  monthSubhead?: string;
}

export interface DateRangePickerClassNames extends DatePickerClassNames {
  /**
   * The band behind a range's days: each calendar cell it spans (`data-range` is `start`,
   * `middle` or `end`), whose background paints it.
   */
  rangeBand?: string;
}

// No `aria-description` and the like: the picker's root is a plain container, and no single
// element in it stands for the whole picker.
interface DatePickerCommonProps extends Omit<WrapperRootDOMProps, DescriptionAria> {
  /**
   * The input mode's text was refused, or is valid again: `true` with the reason (`format`,
   * `outOfRange` or `unavailable`) when leaving a field or Enter commits text it refuses, and
   * `false` with `null` when a commit, a new value, the form's reset, the switch to the calendar
   * or new limits (`min`, `max`, `isDateUnavailable`) leave it valid: a date these let after all is
   * given to `onChange` then. A refused picker that leaves the page (its dialog closed, a new `key`) or is
   * hidden by an `Activity` calls `false` as well. `onChange` only gives dates, so this is what
   * holds back a Save of your own while the picker shows a text its value isn't. A field emptied while the picker keeps its date is refused too, as `format`. A
   * range is refused while either of its fields is, with the start's reason, or else the end's.
   * A Save of your own takes the focus before it reads the answer: a typed text is read as the
   * focus leaves the field, which a screen reader's click doesn't make it do.
   */
  onInvalidChange?: (invalid: boolean, reason: DateInvalidReason | null) => void;
  /** Earliest date allowed; earlier days are disabled. */
  min?: DateValue;
  /** Latest date allowed; later days are disabled. */
  max?: DateValue;
  /** Returns `true` for a day that can't be picked (it shows disabled). */
  isDateUnavailable?: (date: DateValue) => boolean;
  /** Show the header (title, headline and mode toggle). @default true */
  header?: boolean;
  /** Show the calendar ↔ text input toggle. @default true */
  modeToggle?: boolean;
  /** Start in calendar or text input mode. @default "calendar" */
  defaultMode?: 'calendar' | 'input';
  /**
   * The order the input mode's dates are typed and written in, apart from the locale, which
   * still names the months and weekdays: `"day-month-year"`, `"month-day-year"` or
   * `"year-month-day"`, with the locale's separators.
   * @default the nearest `LocaleProvider`'s `dateOrder`, or the locale's own order
   */
  dateOrder?: DateOrder;
  /**
   * First and last years of the year list (and of a range's month list). Years outside
   * `min` / `max` are shown disabled. Eight digits typed alone are read year first
   * (`20101112`) when only so their year is one of these. @default [1900, 2100]
   */
  yearRange?: [number, number];
  /**
   * Words the picker shows and announces, with English defaults. A {@link LabelsProvider} sets them
   * for the whole app.
   */
  labels?: Partial<DatePickerLabels>;
  /**
   * Web density of the input mode's text fields, `0` to `-3`: each step takes 4px off them
   * (56px at 0, 44px at -3). The calendar keeps its size: M3 doesn't make date pickers denser,
   * since their 48px day targets are part of their accessibility. Left out, the fields take
   * the density of the nearest `ThemeProvider` or `ThemeScope`.
   * @default 0
   */
  density?: Density;
  /** The root `<div>`'s id. */
  id?: string;
  /** Ref to the root `<div>` element. */
  ref?: Ref<HTMLDivElement>;
  /** Classes for the root element, merged with `classNames.root`; consumer classes win. */
  className?: string;
  /** Inline styles for the root element. */
  style?: CSSProperties;
  /** Classes for each part, by slot. */
  classNames?: DatePickerClassNames;
  /** `data-*` attributes go to the root. */
  [data: `data-${string}`]: string | number | boolean | undefined;
}

export type DatePickerProps = DatePickerCommonProps & {
  /** The selected date (controlled); `null` for none. Another one turns the calendar to its month. */
  value?: CalendarDate | null;
  /** Initial date when uncontrolled. @default null */
  defaultValue?: CalendarDate | null;
  /** Called with the date the user picks or types. */
  onChange?: (value: CalendarDate) => void;
};

export interface DateRange {
  start: CalendarDate;
  end: CalendarDate;
}

export type DateRangePickerProps = Omit<DatePickerCommonProps, 'classNames'> & {
  /** Classes for each part, by slot. */
  classNames?: DateRangePickerClassNames;
  /** The selected range (controlled); `null` for none. Another one turns the calendar to its start. */
  value?: DateRange | null;
  /** Initial range when uncontrolled. @default null */
  defaultValue?: DateRange | null;
  /** Called with the range once both its start and end are picked or typed. */
  onChange?: (value: DateRange) => void;
  /**
   * `scroll` lists the months one under another and scrolls vertically, as the M3 modal
   * range picker does; `paged` shows one month at a time with previous / next buttons and
   * a year list, like the date picker. @default "scroll"
   */
  monthLayout?: 'scroll' | 'paged';
};

/**
 * M3 modal date picker (Compose's `DatePicker`): a header with the selected date, a month
 * grid you page with the arrows, a horizontal swipe or Page Up / Down, a year list, and a
 * text input mode. Put it in a {@link PickerDialog} for the modal form; {@link DateField}
 * is the docked form. Values are `@internationalized/date` dates, and the picker shows the
 * Gregorian calendar in every locale, in the locale's words and digits, and gives `onChange`
 * Gregorian dates, whatever calendar `value`, `min` and `max` are in.
 *
 * @example
 * <DatePicker value={date} onChange={setDate} />
 */
export function DatePicker(props: DatePickerProps) {
  return (
    <DomDirectionLocale>
      {(directionRef) => (
        <GregorianLocale>
          <SingleDatePicker {...props} directionRef={directionRef} />
        </GregorianLocale>
      )}
    </DomDirectionLocale>
  );
}

/**
 * M3 date range picker (Compose's `DateRangePicker`): select a start and an end date on a
 * vertically scrolling list of months, or type them in input mode.
 *
 * @example
 * <DateRangePicker value={range} onChange={setRange} />
 */
export function DateRangePicker(props: DateRangePickerProps) {
  return (
    <DomDirectionLocale>
      {(directionRef) => (
        <GregorianLocale>
          <RangeDatePicker {...props} directionRef={directionRef} />
        </GregorianLocale>
      )}
    </DomDirectionLocale>
  );
}

type Inner<P> = P & { directionRef: (element: HTMLElement | null) => void };

function SingleDatePicker(props: Inner<DatePickerProps>) {
  const { locale } = useLocale();
  const confirm = useContext(PickerDialogContext);
  const clear = useContext(ClearDateContext);
  const [refusal, setRefusal] = useState<DateInvalidReason | null>(null);
  useInvalidChange(refusal, props.onInvalidChange);
  const [value, setControlledValue] = useControlledState(
    toGregorian(props.value),
    toGregorian(props.defaultValue) ?? null,
    props.onChange as (value: CalendarDate | null) => void,
  );
  const [appChanges, give] = useAppChanges(value?.toString() ?? '');
  const setValue = (date: CalendarDate) => {
    give(date.toString());
    setControlledValue(date);
  };
  const min = toGregorian(props.min);
  const max = toGregorian(props.max);
  const served = useServedDay(value !== null);
  const state = useCalendarState({
    value,
    defaultFocusedValue: served.day,
    onChange: (date) => setValue(date as CalendarDate),
    minValue: min,
    maxValue: max,
    isDateUnavailable: props.isDateUnavailable,
    locale,
    createCalendar: createGregorianCalendar,
  });
  // Another date from the app: its month, and its day for Enter, as in DateField's docked calendar.
  // The month the person went to stays through anything else.
  const [seenChanges, setSeenChanges] = useState(appChanges);
  // The text input mode gives way to the date there is, typed there or not, as Compose's display
  // mode does: read in the next render, since leaving the field may have just saved it.
  const [inputEnds, setInputEnds] = useState(0);
  const [seenEnds, setSeenEnds] = useState(inputEnds);
  if (appChanges !== seenChanges || inputEnds !== seenEnds) {
    setSeenChanges(appChanges);
    setSeenEnds(inputEnds);
    if (value) state.setFocusedDate(value);
  }
  const formatter = usePageDateFormatter({ dateStyle: 'medium' });
  const labels = useLabels('DatePicker', NO_DEFAULT_LABELS, props.labels);
  const headline = value
    ? formatter.format(value.toDate(getLocalTimeZone()))
    : (labels.noSelection ?? 'Selected date');
  return (
    <PickerFrame
      {...props}
      labels={labels}
      range={false}
      served={served}
      state={state}
      headline={headline}
      onInputEnd={() => {
        setRefusal(null);
        setInputEnds(inputEnds + 1);
      }}
      input={
        <DateInput
          label={labels.dateLabel ?? 'Date'}
          value={value}
          onCommit={(date) => (date ? setValue(date) : clear?.())}
          clearable={clear !== null}
          onRefusalChange={setRefusal}
          onEnter={(date) => (date || value) && confirm?.confirmFromPicker?.()}
          min={min}
          max={max}
          isDateUnavailable={props.isDateUnavailable}
          yearRange={props.yearRange}
          dateOrder={props.dateOrder}
          labels={labels}
          density={props.density}
          className="w-full"
        />
      }
    />
  );
}

/** A range the app gives, its ends in the Gregorian calendar. */
const toGregorianRange = <T extends DateRange | null | undefined>(range: T): T =>
  range && ({ start: toGregorian(range.start), end: toGregorian(range.end) } as T);

/** A range by its dates: an app may give the same ones in a new object with each render. */
const rangeKey = (range: DateRange | null) => (range ? `${range.start}/${range.end}` : '');

/** Whole months from `from` to `to`. */
const monthsBetween = (from: CalendarDate, to: CalendarDate) =>
  (to.year - from.year) * 12 + (to.month - from.month);

function RangeDatePicker({ monthLayout = 'scroll', ...props }: Inner<DateRangePickerProps>) {
  const { locale } = useLocale();
  const confirm = useContext(PickerDialogContext);
  const [startRefusal, setStartRefusal] = useState<DateInvalidReason | null>(null);
  const [endRefusal, setEndRefusal] = useState<DateInvalidReason | null>(null);
  useInvalidChange(startRefusal ?? endRefusal, props.onInvalidChange);
  const [value, setControlledValue] = useControlledState(
    useMemo(() => toGregorianRange(props.value), [props.value]),
    toGregorianRange(props.defaultValue) ?? null,
    props.onChange as (value: DateRange | null) => void,
  );
  const [appChanges, give] = useAppChanges(rangeKey(value));
  const setValue = (range: DateRange) => {
    give(rangeKey(range));
    setControlledValue(range);
  };
  const min = toGregorian(props.min);
  const max = toGregorian(props.max);
  // The scrolling list shows every month of the year range (within min / max) at once.
  const [firstYear, lastYear] = props.yearRange ?? [1900, 2100];
  const scroll = monthLayout === 'scroll';
  const listStart = maxDate(new CalendarDate(firstYear, 1, 1), min ? toCalendarDate(min) : null)!;
  const listEnd = minDate(new CalendarDate(lastYear, 12, 31), max ? toCalendarDate(max) : null)!;
  const months = scroll ? monthsBetween(listStart, listEnd) + 1 : 1;
  // The same object each render: React Stately asks `isDateUnavailable` about every day of it
  // again when it changes, on each day the pointer passes while a range is being picked.
  const visibleDuration = useMemo(() => ({ months }), [months]);
  const served = useServedDay(value !== null);
  const state = useRangeCalendarState({
    value,
    defaultFocusedValue: served.day,
    onChange: (range) => setValue(range as DateRange),
    minValue: scroll ? listStart : min,
    maxValue: scroll ? listEnd : max,
    isDateUnavailable: props.isDateUnavailable,
    visibleDuration,
    locale,
    createCalendar: createGregorianCalendar,
  });
  // A start with its end still open gives way to another range from the app (its own Clear or
  // preset), which it would be saved over, and to limits that no longer let it. The app's answer to
  // a range picked here is neither.
  const { isDateUnavailable } = props;
  const anchor = state.anchorDate;
  const [seenChanges, setSeenChanges] = useState(appChanges);
  const [turns, setTurns] = useState(0);
  // As in `SingleDatePicker`.
  const [inputEnds, setInputEnds] = useState(0);
  const [seenEnds, setSeenEnds] = useState(inputEnds);
  if (inputEnds !== seenEnds) {
    setSeenEnds(inputEnds);
    if (value) state.setFocusedDate(value.start);
  }
  const isAppChange = appChanges !== seenChanges;
  if (
    anchor &&
    (isAppChange ||
      (min && anchor.compare(toCalendarDate(min)) < 0) ||
      (max && anchor.compare(toCalendarDate(max)) > 0) ||
      isDateUnavailable?.(anchor))
  ) {
    state.setAnchorDate(null);
  } else if (isAppChange) {
    // The calendar turns to the new range's start, once no open start holds it to the days that
    // one can reach.
    setSeenChanges(appChanges);
    if (value) {
      state.setFocusedDate(value.start);
      setTurns(turns + 1);
    }
  }
  // The years only where they differ: "Mar 20 – Mar 20" would read as one day.
  const spansYears = !anchor && value !== null && value.start.year !== value.end.year;
  const formatter = usePageDateFormatter({
    month: 'short',
    day: 'numeric',
    ...(spansYears && { year: 'numeric' }),
  });
  const labels = useLabels('DatePicker', NO_DEFAULT_LABELS, props.labels);
  const format = (date: CalendarDate) => formatter.format(date.toDate(getLocalTimeZone()));
  // While a new range is being picked, its first day is the start and the end is still open
  // (Compose's headline: "Mar 20 – End date"), not the range it replaces.
  const headline = anchor
    ? `${format(anchor)} – ${labels.endDateLabel ?? 'End date'}`
    : value
      ? `${format(value.start)} – ${format(value.end)}`
      : (labels.noSelection ?? 'Start date – End date');
  // A press outside the calendar, or the focus leaving it, ends an open range on the focused day
  // (React Aria's `useRangeCalendar`). A screen reader's press on the dialog's Save is a click alone
  // that does neither, so the range is ended here, before it's saved.
  const endRange = useRef(() => {});
  useLayoutEffect(() => {
    endRange.current = () => {
      if (state.anchorDate) state.commitSelection();
    };
  });
  useEffect(
    () =>
      confirm?.addCheck(() => {
        endRange.current();
        return true;
      }),
    [confirm],
  );
  // A range holds no unavailable day, as in the calendar, which ends it before the first one.
  const isBroken = ({ start, end }: DateRange) => {
    if (!isDateUnavailable) return false;
    // The end is looked for before the next day: after 9999-12-31, the calendar's last, there is none.
    for (let day = start; ; day = day.add({ days: 1 })) {
      if (isDateUnavailable(day)) return true;
      if (day.compare(end) >= 0) return false;
    }
  };
  // The range there is now: both ends can be taken in one go, the second after the first.
  const taken = useRef<DateRange | null>(null);
  useLayoutEffect(() => {
    taken.current = null;
  });
  const withStart = (start: CalendarDate): DateRange => {
    const now = taken.current ?? value;
    const range = { start, end: now && now.end.compare(start) >= 0 ? now.end : start };
    return isBroken(range) ? { start, end: start } : range;
  };
  const withEnd = (end: CalendarDate): DateRange => {
    const now = taken.current ?? value;
    return { start: now && now.start.compare(end) <= 0 ? now.start : end, end };
  };
  // Typing one end can move the other, which may hold a text it refuses.
  const startInput = useRef<DateInputHandle>(null);
  const endInput = useRef<DateInputHandle>(null);
  const commitStart = (start: CalendarDate) => {
    const range = (taken.current = withStart(start));
    endInput.current?.moved(range.end);
    setValue(range);
  };
  const commitEnd = (end: CalendarDate) => {
    const range = (taken.current = withEnd(end));
    startInput.current?.moved(range.start);
    setValue(range);
  };
  const common = {
    min,
    max,
    yearRange: props.yearRange,
    dateOrder: props.dateOrder,
    labels,
    density: props.density,
    clearable: false,
    className: 'w-full',
  };
  return (
    <PickerFrame
      {...props}
      labels={labels}
      range
      scroll={scroll}
      turns={turns}
      served={served}
      state={state}
      headline={headline}
      onInputEnd={() => {
        setStartRefusal(null);
        setEndRefusal(null);
        setInputEnds(inputEnds + 1);
      }}
      input={
        <>
          <DateInput
            {...common}
            label={labels.startDateLabel ?? 'Start date'}
            value={value?.start ?? null}
            isDateUnavailable={isDateUnavailable}
            handleRef={startInput}
            onCommit={(start) => start && commitStart(start)}
            onRefusalChange={setStartRefusal}
          />
          <DateInput
            {...common}
            label={labels.endDateLabel ?? 'End date'}
            value={value?.end ?? null}
            isDateUnavailable={(end) => isBroken(withEnd(toCalendarDate(end)))}
            handleRef={endInput}
            onCommit={(end) => end && commitEnd(end)}
            onRefusalChange={setEndRefusal}
            onEnter={() => value && confirm?.confirmFromPicker?.()}
          />
        </>
      }
    />
  );
}

function PickerFrame({
  range,
  scroll = false,
  turns = 0,
  served,
  state,
  headline,
  input,
  onInputEnd,
  header = true,
  modeToggle = true,
  defaultMode = 'calendar',
  yearRange = [1900, 2100],
  labels = {},
  id,
  ref,
  className,
  style,
  classNames,
  directionRef,
  ...rest
}: Inner<Omit<DatePickerCommonProps, 'classNames'>> & {
  classNames?: DateRangePickerClassNames | undefined;
  range: boolean;
  scroll?: boolean;
  /** How often the calendar has turned to a range the app gave. */
  turns?: number;
  served: ReturnType<typeof useServedDay>;
  state: CalendarState | RangeCalendarState;
  headline: string;
  input: ReactNode;
  /** The input mode gives way to the calendar, and its fields go with what they refused. */
  onInputEnd: () => void;
  value?: unknown;
  defaultValue?: unknown;
  onChange?: unknown;
}) {
  const { root: data } = splitRootProps(rest, { wrapper: true });
  const [mode, setMode] = useState(defaultMode);
  // Set once the mode has been switched, so only a switch animates (not the first render).
  const [switched, setSwitched] = useState(false);
  const [years, setYears] = useState(false);
  // The picker's height follows the view on the default spatial spring (Compose's
  // `SizeTransform` in its display mode animation), as the views swap.
  const { attach: attachSize, capture: captureSize } = useSizeTransform<HTMLDivElement>(mode);
  const pickerRef = useRef<HTMLDivElement>(null);
  const rootRef = useMemo(
    () => mergeRefs<HTMLDivElement>(ref, attachSize, directionRef, pickerRef),
    [ref, attachSize, directionRef],
  );
  const todayTurns = useTurnToToday(served.day, state, pickerRef);
  // The outgoing view fades out as it slides away (Compose: up 48px as the input comes in,
  // down by its whole height as the calendar comes back), clipped with the new one.
  const {
    attachView: attachExitView,
    attachSlot: attachExitSlot,
    capture: captureExit,
  } = useViewExit(mode);
  // Switched by a click alone, with a range still open: it ends as it would have by a mouse, for
  // the fields to show it. After each render, for the state there is then.
  useLayoutEffect(() => {
    if (mode === 'input' && 'anchorDate' in state && state.anchorDate) state.commitSelection();
  });
  const styles = datePickerStyles({ range });
  const title =
    mode === 'input'
      ? (labels.inputTitle ?? (range ? 'Enter dates' : 'Enter date'))
      : (labels.title ?? (range ? 'Select dates' : 'Select date'));
  const bodyProps = {
    styles,
    todayTurns,
    years,
    setYears,
    yearRange,
    labels,
    className: classNames?.body,
    classNames,
  };
  return (
    <div
      {...data}
      {...served.servedOn}
      id={id}
      ref={rootRef}
      style={style}
      // The modal date picker's component tokens (date-picker-tokens.ts).
      data-tokens={mergeDataTokens('md-comp-date-picker-modal', data)}
      data-years={years || undefined}
      data-mode={mode}
      className={styles.root({ class: cn(classNames?.root, className) })}
    >
      {header && (
        <div className={styles.header({ class: classNames?.header })}>
          <div className={styles.title({ class: classNames?.title })}>{title}</div>
          <div className={styles.headlineRow()}>
            <div
              aria-live="polite"
              data-slot="headline"
              className={styles.headline({ class: classNames?.headline })}
            >
              {headline}
            </div>
            {modeToggle && (
              <IconButton
                variant="standard"
                // The picker's surface isn't dense, only its input mode's fields.
                density={0}
                icon={mode === 'calendar' ? <EditIcon /> : <CalendarIcon />}
                aria-label={
                  mode === 'calendar'
                    ? (labels.inputMode ?? 'Switch to text input mode')
                    : (labels.calendarMode ?? 'Switch to calendar input mode')
                }
                onPress={({ target }) => {
                  // A click alone leaves the focus in the field, which would go with its text unread.
                  if (mode === 'input') (target as HTMLElement).focus({ preventScroll: true });
                  captureSize();
                  captureExit(mode === 'calendar' ? '-48px' : '100%');
                  setSwitched(true);
                  setMode(mode === 'calendar' ? 'input' : 'calendar');
                  if (mode === 'input') onInputEnd();
                }}
              />
            )}
          </div>
        </div>
      )}
      <div className={styles.modeStack()}>
        <div
          key={mode}
          ref={attachExitView}
          data-enter={switched ? mode : undefined}
          className={styles.modeView()}
        >
          {mode === 'input' ? (
            <div className={styles.input({ class: classNames?.body })}>{input}</div>
          ) : range && scroll ? (
            <RangeMonthList
              state={state as RangeCalendarState}
              turns={turns + todayTurns}
              {...bodyProps}
            />
          ) : range ? (
            <RangeCalendarBody state={state as RangeCalendarState} {...bodyProps} />
          ) : (
            <SingleCalendarBody state={state as CalendarState} {...bodyProps} />
          )}
        </div>
        <div ref={attachExitSlot} aria-hidden="true" inert className={styles.modeExit()} />
      </div>
    </div>
  );
}

interface BodyProps {
  styles: ReturnType<typeof datePickerStyles>;
  /** How often a served calendar has turned to the person's today. */
  todayTurns: number;
  years: boolean;
  setYears: (open: boolean) => void;
  yearRange: [number, number];
  labels: Partial<DatePickerLabels>;
  className?: string | undefined;
  classNames?: DateRangePickerClassNames | undefined;
}

function SingleCalendarBody({ state, ...props }: BodyProps & { state: CalendarState }) {
  const { calendarProps, prevButtonProps, nextButtonProps } = useCalendar({}, state);
  return (
    <CalendarBody
      {...props}
      state={state}
      calendarProps={calendarProps}
      prevButtonProps={prevButtonProps}
      nextButtonProps={nextButtonProps}
    />
  );
}

function RangeCalendarBody({ state, ...props }: BodyProps & { state: RangeCalendarState }) {
  const ref = useRef<HTMLDivElement>(null);
  const { calendarProps, prevButtonProps, nextButtonProps } = useRangeCalendar({}, state, ref);
  return (
    <CalendarBody
      {...props}
      bodyRef={ref}
      state={state}
      calendarProps={calendarProps}
      prevButtonProps={prevButtonProps}
      nextButtonProps={nextButtonProps}
    />
  );
}

function CalendarBody({
  state,
  calendarProps,
  prevButtonProps,
  nextButtonProps,
  styles,
  todayTurns,
  years,
  setYears,
  yearRange,
  labels,
  className,
  classNames,
  bodyRef,
}: BodyProps & {
  state: CalendarState | RangeCalendarState;
  calendarProps: HTMLAttributes<HTMLElement>;
  prevButtonProps: AriaButtonProps;
  nextButtonProps: AriaButtonProps;
  bodyRef?: Ref<HTMLDivElement>;
}) {
  const confirm = useContext(PickerDialogContext);
  const monthFormatter = usePageDateFormatter({ month: 'long', year: 'numeric' });
  const monthLabel = monthFormatter.format(state.visibleRange.start.toDate(getLocalTimeZone()));
  const menuRef = useRef<HTMLButtonElement>(null);
  const [focusYears, setFocusYears] = useState(false);
  // Compose shrinks the year list and fades it out (`shrinkVertically` + `fadeOut`); the
  // first of the two transitions to end removes it.
  const yearsPresence = usePresence(years, ['clip-path', 'opacity']);
  const { swipeProps, slideKey, slideDirection } = useMonthSwipe(state, years, todayTurns);
  const onKeyDownCapture = usePickerKeys(state, {
    onConfirm: confirm?.confirmFromPicker,
    onMonthMenu: () => menuRef.current?.focus(),
    onYearMenu: () => {
      setFocusYears(true);
      setYears(true);
    },
  });
  return (
    <div
      {...calendarProps}
      // The whole body takes the swipe while it shows days: the month row, the weekday row and
      // all six weeks, and in a full-screen dialog everything below the header's divider
      // (the body fills the window there). The year list scrolls instead.
      {...swipeProps}
      ref={bodyRef}
      onKeyDownCapture={onKeyDownCapture}
      className={styles.body({ class: className })}
    >
      <div className={styles.nav()}>
        <TooltipTrigger>
          <Button
            ref={menuRef}
            variant="text"
            className={cn('text-on-surface-variant', classNames?.yearButton)}
            aria-label={`${monthLabel}, ${years ? (labels.showDays ?? 'Switch to selecting a day') : (labels.showYears ?? 'Switch to selecting a year')}`}
            onPress={() => {
              setFocusYears(false);
              setYears(!years);
            }}
          >
            {/* The drop-down arrow trails the label here, which Button's one leading icon can't do. */}
            <span className="inline-flex items-center gap-[8px]">
              <span aria-live="polite">{monthLabel}</span>
              <span
                aria-hidden="true"
                className="inline-flex size-[20px] items-center justify-center"
              >
                <span className={styles.yearButtonIcon()}>
                  <ArrowDropDownIcon />
                </span>
              </span>
            </span>
          </Button>
          <LazyTooltip>{labels.yearsTooltip ?? 'Choose a year (Shift+Y)'}</LazyTooltip>
        </TooltipTrigger>
        {!years && (
          <div className={styles.navButtons()}>
            <ShortcutIconButton
              icon={<ChevronLeftIcon />}
              label={labels.previousMonth ?? 'Previous month'}
              tooltip={labels.previousMonthTooltip ?? 'Previous month (Page Up)'}
              onPress={prevButtonProps.onPress as () => void}
              disabled={prevButtonProps.isDisabled}
            />
            <ShortcutIconButton
              icon={<ChevronRightIcon />}
              label={labels.nextMonth ?? 'Next month'}
              tooltip={labels.nextMonthTooltip ?? 'Next month (Page Down)'}
              onPress={nextButtonProps.onPress as () => void}
              disabled={nextButtonProps.isDisabled}
            />
          </div>
        )}
      </div>
      {!years && (
        <div className={styles.swipe()}>
          <div key={slideKey} data-direction={slideDirection} className={styles.slide()}>
            <CalendarGrid state={state} styles={styles} classNames={classNames} />
          </div>
        </div>
      )}
      {/* Closing, the list stays over the grid until it has shrunk and faded away. */}
      {yearsPresence.isPresent && (
        <YearList
          state={state}
          styles={styles}
          yearRange={yearRange}
          className={classNames?.year}
          label={labels.yearList ?? 'Year'}
          autoFocus={focusYears}
          exiting={yearsPresence.isExiting}
          exitProps={yearsPresence.exitProps}
          onPick={() => setYears(false)}
        />
      )}
    </div>
  );
}

/**
 * The range picker's months, one under another in a vertical scroll (M3: "To navigate
 * across months, scroll vertically"), under a single weekday row. Only the months in view
 * (and the focused one) are rendered; the rest are spacers of the same fixed height.
 */
function RangeMonthList({
  state,
  turns,
  styles,
  className,
  classNames,
}: BodyProps & { state: RangeCalendarState; turns: number }) {
  const confirm = useContext(PickerDialogContext);
  const ref = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const { calendarProps } = useRangeCalendar({}, state, ref);
  const { locale } = useLocale();
  const first = state.visibleRange.start;
  const count = monthsBetween(first, state.visibleRange.end) + 1;
  const focusedIndex = monthsBetween(first, state.focusedDate);
  // The months in view, as indexes: a scroll within them renders nothing.
  const [view, setView] = useState({ first: focusedIndex, last: focusedIndex + 1 });
  const weekdays = usePageDateFormatter({ weekday: 'narrow' });
  const longWeekdays = usePageDateFormatter({ weekday: 'long' });
  const subhead = usePageDateFormatter({ month: 'long', year: 'numeric' });
  const onKeyDownCapture = usePickerKeys(state, {
    onConfirm: confirm?.confirmFromPicker,
    onMonthMenu: () => undefined,
    onYearMenu: () => undefined,
  });

  // Open on the focused month (the range's start, or today), then follow the scroll.
  const initialTop = useRef(focusedIndex * MONTH_HEIGHT);
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    // A list out of sight (`display: none` above it) can't scroll, so it scrolls to the focused
    // month once it shows; it used to open on the range's first month.
    let opened = list.getClientRects().length > 0;
    list.scrollTop = initialTop.current;
    const measure = () => {
      if (!opened && list.clientHeight > 0) {
        opened = true;
        list.scrollTop = initialTop.current;
      }
      const first = Math.floor(list.scrollTop / MONTH_HEIGHT);
      const bottom = list.scrollTop + (list.clientHeight || MONTH_HEIGHT);
      const last = Math.floor(bottom / MONTH_HEIGHT);
      setView((now) => (now.first === first && now.last === last ? now : { first, last }));
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(list);
    list.addEventListener('scroll', measure, { passive: true });
    return () => {
      observer?.disconnect();
      list.removeEventListener('scroll', measure);
    };
  }, []);

  // Turned to a range the app gave: the list goes to its first month, unless that shows whole. The
  // month is the one there is in the render that turned it, not where the person goes from there.
  const turnedTo = useRef({ turns, index: focusedIndex });
  useLayoutEffect(() => {
    if (turnedTo.current.turns === turns) return;
    turnedTo.current = { turns, index: focusedIndex };
    const top = focusedIndex * MONTH_HEIGHT;
    initialTop.current = top;
    const list = listRef.current;
    if (!list) return;
    const bottom = list.scrollTop + list.clientHeight;
    if (top < list.scrollTop || top + MONTH_HEIGHT > bottom) list.scrollTop = top;
  }, [turns, focusedIndex]);

  // The months in view and one either side. The focused day's month is always among them, on its
  // own when it's further off: a scroll never takes the focus, or the calendar's Tab stop, away.
  const from = Math.max(0, view.first - 1);
  const to = Math.min(count - 1, view.last + 1);
  const drawn = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  if (focusedIndex < from) drawn.unshift(focusedIndex);
  if (focusedIndex > to) drawn.push(focusedIndex);
  const weekStart = startOfWeek(first, locale);

  return (
    <div
      {...mergeProps(calendarProps, { onKeyDownCapture })}
      ref={ref}
      className={styles.body({ class: cn('min-h-0 flex-1', className) })}
    >
      <div aria-hidden="true" className={styles.weekdayRow()}>
        {Array.from({ length: 7 }, (_, index) => {
          const day = weekStart.add({ days: index }).toDate(getLocalTimeZone());
          return (
            <span
              key={index}
              title={longWeekdays.format(day)}
              className={styles.weekdayCell({ class: classNames?.weekday })}
            >
              {weekdays.format(day)}
            </span>
          );
        })}
      </div>
      <div ref={listRef} className={styles.months()}>
        <div style={{ height: drawn[0]! * MONTH_HEIGHT }} />
        {drawn.map((index, i) => {
          const month = first.add({ months: index });
          // The room of the months left out between the focused one and the others.
          const skipped = i === 0 ? 0 : index - drawn[i - 1]! - 1;
          return (
            <div
              key={month.toString()}
              className="h-[336px]"
              style={{ marginTop: skipped * MONTH_HEIGHT }}
            >
              <div
                aria-hidden="true"
                className={styles.monthSubhead({ class: classNames?.monthSubhead })}
              >
                {subhead.format(month.toDate(getLocalTimeZone()))}
              </div>
              <CalendarGrid state={state} styles={styles} month={month} classNames={classNames} />
            </div>
          );
        })}
        <div style={{ height: (count - 1 - drawn.at(-1)!) * MONTH_HEIGHT }} />
      </div>
    </div>
  );
}

/** A month in the scrolling list: its 48px subhead and six 48px weeks. */
const MONTH_HEIGHT = 336;

function YearList({
  state,
  styles,
  yearRange,
  className,
  label,
  autoFocus,
  exiting,
  exitProps,
  onPick,
}: {
  state: CalendarState | RangeCalendarState;
  styles: ReturnType<typeof datePickerStyles>;
  yearRange: [number, number];
  className: string | undefined;
  label: string;
  autoFocus: boolean;
  /** Closing: drawn over the grid, out of the accessibility tree and taking no presses. */
  exiting: boolean;
  exitProps: { onTransitionEnd: (event: TransitionEvent<HTMLElement>) => void };
  onPick: () => void;
}) {
  const current = useToday()?.year;
  const focusedYear = state.focusedDate.year;
  // The locale's digits, as the month and year above the list.
  const digits = usePageNumberFormatter({ useGrouping: false });
  const minYear = state.minValue?.year ?? -Infinity;
  const maxYear = state.maxValue?.year ?? Infinity;
  const openYear = openingYear(
    focusedYear,
    yearRange,
    state.minValue ? toCalendarDate(state.minValue) : undefined,
    state.maxValue ? toCalendarDate(state.maxValue) : undefined,
  );
  // Open on the focused year, as Compose scrolls the year list to it.
  const listRef = useOpenOnTabStop(autoFocus, !exiting);
  return (
    <div
      {...exitProps}
      role="radiogroup"
      aria-label={label}
      aria-hidden={exiting || undefined}
      inert={exiting || undefined}
      data-exiting={exiting || undefined}
      className={styles.years()}
      ref={listRef}
    >
      {Array.from({ length: yearRange[1] - yearRange[0] + 1 }, (_, i) => yearRange[0] + i).map(
        (year) => (
          <ChoiceButton
            key={year}
            selected={year === focusedYear}
            tabStop={year === openYear}
            disabled={year < minYear || year > maxYear}
            data-current={year === current || undefined}
            steps={YEAR_STEPS}
            className={styles.year({ class: className })}
            onPick={() => {
              state.setFocusedDate(state.focusedDate.set({ year }));
              onPick();
            }}
          >
            {digits.format(year)}
          </ChoiceButton>
        ),
      )}
    </div>
  );
}

/** Three years to a row. */
const YEAR_STEPS = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 };
