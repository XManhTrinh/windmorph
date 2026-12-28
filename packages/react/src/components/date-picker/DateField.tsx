'use client';

import {
  getLocalTimeZone,
  toCalendarDate,
  type CalendarDate,
  type DateValue,
} from '@internationalized/date';
import {
  useRef,
  useState,
  type AriaAttributes,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import { useCalendar, useDialog, useLocale } from 'react-aria';
import { useCalendarState, useOverlayTriggerState } from 'react-stately';
import { useControlledState } from 'react-stately/useControlledState';
import { NO_DEFAULT_LABELS, useLabels } from '../labels/use-labels';
import { DomDirectionLocale } from '../../primitives/DomDirectionLocale';
import { usePageDateFormatter } from '../../primitives/use-page-date-formatter';
import { usePageNumberFormatter } from '../../primitives/use-page-number-formatter';
import { useRootRef } from '../../primitives/use-root-ref';
import { cn } from '../../utils/cn';
import {
  ariaFlag,
  pickDescriptionAria,
  splitRootProps,
  type WrapperRootDOMProps,
} from '../../utils/root-props';
import { Button } from '../button/Button';
import { IconButton } from '../icon-button/IconButton';
import type { Density } from '../../tokens/density';
import { OptionPopover } from '../select/option-list';
import type { TextFieldClassNames } from '../text-field/TextField';
import { LazyTooltip } from '../tooltip/lazy-tooltip';
import { closeOnLoadError } from '../../utils/close-on-load-error';
import { useAppChanges } from '../../utils/use-app-changes';
import { useDraft } from '../../utils/use-draft';
import { useDismissWhileLoading } from '../../utils/use-dismiss-while-loading';
import { onDemand, usePreloadOnIntent } from '../../utils/load-on-demand';
import { useLoaded } from '../../utils/use-loaded';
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
import {
  DateInput,
  type DateInputHandle,
  type DateInputLabels,
  type DateInvalidReason,
} from './DateInput';
import type { DateOrder } from './date-format';
import type { CompactDateDialogProps } from './CompactDateDialog';
import { COMPACT_WINDOW, useMediaQuery } from './use-media-query';
import { datePickerStyles, dockedDatePickerStyles } from './date-picker-styles';
import { createGregorianCalendar, GregorianLocale, toGregorian } from './gregorian';
import {
  ArrowDropDownIcon,
  CalendarIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from './picker-icons';

/** Words of a {@link DateField}, for localisation. */
export interface DateFieldLabels extends DateInputLabels {
  /** The calendar icon button. @default "Open calendar" */
  openCalendar: string;
  /** Name of the dropdown calendar. @default "Choose a date" */
  calendar: string;
  /** The previous month button. @default "Previous month" */
  previousMonth: string;
  /** The next month button. @default "Next month" */
  nextMonth: string;
  /** Tooltip of the previous month button. @default "Previous month (Page Up)" */
  previousMonthTooltip: string;
  /** Tooltip of the next month button. @default "Next month (Page Down)" */
  nextMonthTooltip: string;
  /** The previous year button. @default "Previous year" */
  previousYear: string;
  /** The next year button. @default "Next year" */
  nextYear: string;
  /** Tooltip of the previous year button. @default "Previous year (Shift+Page Up)" */
  previousYearTooltip: string;
  /** Tooltip of the next year button. @default "Next year (Shift+Page Down)" */
  nextYearTooltip: string;
  /** Added to the month menu button's name. @default "Choose a month" */
  chooseMonth: string;
  /** Added to the year menu button's name. @default "Choose a year" */
  chooseYear: string;
  /** Tooltip of the month menu button. @default "Choose a month (Shift+M)" */
  monthMenuTooltip: string;
  /** Tooltip of the year menu button. @default "Choose a year (Shift+Y)" */
  yearMenuTooltip: string;
  /** Name of the month list. @default "Month" */
  monthList: string;
  /** Name of the year list. @default "Year" */
  yearList: string;
  /** The calendar's dismissing action. @default "Cancel" */
  cancel: string;
  /** The calendar's confirming action. @default "OK" */
  ok: string;
}

export interface DateFieldClassNames extends Omit<
  TextFieldClassNames,
  'leadingIcon' | 'prefix' | 'suffix' | 'counter'
> {
  /** The text field's root; `className` goes here too. */
  root?: string;
  /** The `<input>`. */
  input?: string;
  /**
   * The calendar's panel: the dropdown panel, or on compact windows the full-screen
   * dialog's surface.
   */
  calendar?: string;
  /**
   * The calendar's month and year menu buttons (on compact windows, the modal picker's one
   * month and year button).
   */
  menuButton?: string;
  /** The calendar's weekday names. */
  weekday?: string;
  /** Each day of the calendar. */
  day?: string;
  /** Each month or year in the calendar's month and year lists. */
  item?: string;
}

export interface DateFieldProps extends WrapperRootDOMProps {
  /** The field's label, e.g. "Date of birth". */
  label: ReactNode;
  /** The date (controlled); `null` for none. */
  value?: CalendarDate | null;
  /**
   * Initial date when uncontrolled, and the one a reset of its form goes back to (React resets a
   * form once its action is done). Changed after a reset, it's shown too until the next edit, as
   * an `<input>`'s. @default null
   */
  defaultValue?: CalendarDate | null;
  /**
   * A date was typed and committed, or picked and confirmed; `null` when cleared, and when the
   * typed text is refused (not a date, before `min`, after `max`, unavailable): the field then
   * shows its error and holds no date. Answer in the same update: a `null` set later is taken for
   * the app's own and empties the field. The reset of a form it's in calls it too when the field
   * keeps its own date, with `defaultValue`; a controlled `value` stays through a reset, as a
   * controlled input's does, so an app that empties its form sets it.
   *
   * After a refusal the value is already `null`, so setting `null` changes nothing: to clear the
   * refused text from the app, give the field a new `key`.
   */
  onChange?: (value: CalendarDate | null) => void;
  /**
   * The typed text was refused, or is valid again: `true` with the reason (`format`,
   * `outOfRange` or `unavailable`) when leaving the field or Enter commits text it refuses, and
   * `false` with `null` when a commit, a date picked in the calendar, a new value, the form's
   * reset or new limits (`min`, `max`, `isDateUnavailable`) leave it valid: a date these let after
   * all is given to `onChange` then. A refused field that leaves the page (a new `key` too) or is hidden by
   * an `Activity` calls `false` as well, so a Save never waits for a field that isn't there.
   * `onChange(null)` can't tell a refused date from a cleared field, and isn't called when the
   * field held no date; this is, so an optional date can still hold a form back.
   * A Save of your own takes the focus before it reads the answer: a typed text is read as the
   * focus leaves the field, which a screen reader's click doesn't make it do.
   * A field made `disabled` or `readOnly` calls `false`, and `true` again once it can be edited, if
   * it's still refused.
   */
  onInvalidChange?: (invalid: boolean, reason: DateInvalidReason | null) => void;
  /** Earliest date allowed; earlier days are disabled. */
  min?: DateValue;
  /** Latest date allowed; later days are disabled. */
  max?: DateValue;
  /** Returns `true` for a day that can't be picked (it shows disabled). */
  isDateUnavailable?: (date: DateValue) => boolean;
  /**
   * First and last years of the year menu; years outside min / max are disabled. Eight digits
   * typed alone are read year first (`20101112`) when only so their year is one of these.
   * @default [1900, 2100]
   */
  yearRange?: [number, number];
  /** Whether the dropdown calendar is open (controlled). */
  open?: boolean;
  /** Whether the dropdown calendar starts open when uncontrolled. @default false */
  defaultOpen?: boolean;
  /** Called when the dropdown calendar opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /**
   * Back closes the open calendar, as Escape does: Android's back gesture closes the dropdown
   * calendar (through a CloseWatcher, where the browser has one), and on compact windows Back
   * (the browser's Back button, Android's back gesture, the iPhone's edge swipe) closes the
   * full-screen picker dialog. `false` leaves Back to the page. The dropdown adds no history
   * entry, so the browser's Back button goes back either way.
   * @default true
   */
  closeOnBack?: boolean;
  /** Helper text below the field. @default the locale's format, such as "MM/DD/YYYY" in en-US */
  supportingText?: ReactNode;
  /** Marks the field invalid, with `errorMessage` below it. */
  invalid?: boolean;
  /** Error text shown below the field while it's invalid, in place of `supportingText`. */
  errorMessage?: ReactNode;
  /** The field must have a date. @default false */
  required?: boolean;
  /** The field and its calendar button can't be used. @default false */
  disabled?: boolean;
  /** The date can be read and focused but not changed. @default false */
  readOnly?: boolean;
  /**
   * More description for the `<input>`, after the supporting or error text: the ids of
   * elements such as a hint that the date must come after another field's.
   */
  'aria-describedby'?: string;
  /** The id of an element with more details about the `<input>`. */
  'aria-details'?: string;
  /** Read as `invalid` when that's left out, for a form library that sets the attribute. */
  'aria-invalid'?: AriaAttributes['aria-invalid'];
  /** Read as `required` when that's left out, for a form library that sets the attribute. */
  'aria-required'?: AriaAttributes['aria-required'];
  /** Read as `readOnly` when that's left out, for a form library that sets the attribute. */
  'aria-readonly'?: AriaAttributes['aria-readonly'];
  /** Form field name; the input submits the typed text. */
  name?: string;
  /**
   * The `<input>`'s `autocomplete`: `"bday"` for the person's own date of birth, so the browser
   * can fill it in and the field states its purpose (WCAG 1.3.5, Identify Input Purpose). A
   * date the browser fills in is read at once, through the same checks as a typed one
   * (`min`, `max`, `isDateUnavailable`, a real date), and `onChange` is called with it; a
   * `YYYY-MM-DD` date is read in every locale. Left `"off"` for any other date, as the browser
   * would otherwise offer the person's earlier entries.
   * @default "off"
   */
  autoComplete?: string;
  /**
   * The order the date is typed and written in, apart from the locale, which still names the
   * calendar's months and weekdays: `"day-month-year"`, `"month-day-year"` or
   * `"year-month-day"`, with the locale's separators. The format hint, the placeholder, the text
   * a date is written as and the text a form submits follow it; a year-first date
   * (`2030-12-31`) is still read as that.
   * @default the nearest `LocaleProvider`'s `dateOrder`, or the locale's own order
   */
  dateOrder?: DateOrder;
  /** The `<input>`'s id, for a `<label for>` or an error summary's link. */
  id?: string;
  /** Icon of the button that opens the calendar. */
  calendarIcon?: ReactElement;
  /**
   * Web density of the typed field, `0` to `-3`: each step takes 4px off it (56px at 0, 44px
   * at -3). The calendar keeps its size: M3 doesn't make date pickers denser, since their 48px
   * day targets are part of their accessibility. Left out, the field takes the density of the
   * nearest `ThemeProvider` or `ThemeScope`.
   * @default 0
   */
  density?: Density;
  /**
   * Words the field and its calendar show and announce, with English defaults.
   * A {@link LabelsProvider} sets them for the whole app.
   */
  labels?: Partial<DateFieldLabels>;
  /** The text field's root. */
  ref?: Ref<HTMLDivElement>;
  /** The `<input>`. */
  inputRef?: Ref<HTMLInputElement>;
  /** Classes for the root element, merged with `classNames.root`; consumer classes win. */
  className?: string;
  /** Inline styles for the root element. */
  style?: CSSProperties;
  /** Classes for each part, by slot. */
  classNames?: DateFieldClassNames;
  /** `data-*` attributes go to the root. */
  [data: `data-${string}`]: string | number | boolean | undefined;
}

/**
 * The full-screen modal picker a {@link DateField} opens on compact windows, loaded with
 * `import()`: a field on a wider window never needs it.
 */
const compactDialog = onDemand<CompactDateDialogProps>(() =>
  import('./CompactDateDialog').then((module) => module.CompactDateDialog),
);

/**
 * M3 docked date picker: an outlined date field you can type in (the locale's separators
 * added as you type, the locale's format as helper text), whose calendar button opens a calendar just below it
 * with month and year menus, previous / next month and year buttons, the days of the
 * months around the shown one, and Cancel / OK. On compact windows (below 600px) the
 * button opens the modal {@link DatePicker} in a full-screen {@link PickerDialog} instead,
 * as M3 recommends there: the 360px docked calendar doesn't fit a phone. That picker's
 * code loads on demand, only on a compact window: when the browser is next idle, or as soon
 * as the pointer or focus reaches the field, so it's in before the first press.
 *
 * Dates are typed, shown and given to `onChange` in the Gregorian calendar in every locale, in the
 * locale's words and digits, whatever calendar `value`, `min` and `max` are in.
 *
 * @example
 * <DateField label="Date" value={date} onChange={setDate} />
 */
export function DateField(props: DateFieldProps) {
  return (
    <DomDirectionLocale>
      {(directionRef) => <DateFieldInner {...props} directionRef={directionRef} />}
    </DomDirectionLocale>
  );
}

function DateFieldInner({
  label,
  value: givenValue,
  defaultValue: givenDefault,
  onChange,
  onInvalidChange,
  min: givenMin,
  max: givenMax,
  isDateUnavailable,
  yearRange = [1900, 2100],
  open,
  defaultOpen,
  onOpenChange,
  closeOnBack = true,
  supportingText,
  invalid: invalidProp,
  errorMessage,
  required: requiredProp,
  disabled,
  readOnly: readOnlyProp,
  'aria-describedby': describedBy,
  'aria-details': details,
  'aria-invalid': ariaInvalid,
  'aria-required': ariaRequired,
  'aria-readonly': ariaReadonly,
  name,
  id,
  autoComplete,
  dateOrder,
  calendarIcon,
  density,
  labels: labelsProp,
  ref,
  inputRef,
  className,
  style,
  classNames,
  directionRef,
  ...rest
}: DateFieldProps & { directionRef: (element: HTMLElement | null) => void }) {
  // The modal picker a compact window shows is a `DatePicker`, so its words apply here too.
  const labels = useLabels(['DatePicker', 'DateField'], NO_DEFAULT_LABELS, labelsProp);
  const { root, rest: aria } = splitRootProps(rest, { wrapper: true });
  const invalid = invalidProp ?? ariaFlag(ariaInvalid);
  const required = requiredProp ?? ariaFlag(ariaRequired);
  const readOnly = readOnlyProp ?? ariaFlag(ariaReadonly);
  // The text field splits them again: the description reaches its `<input>`, after its own.
  const data = {
    ...root,
    ...pickDescriptionAria(aria),
    ...(describedBy !== undefined && { 'aria-describedby': describedBy }),
    ...(details !== undefined && { 'aria-details': details }),
  };
  const valueProp = toGregorian(givenValue);
  const defaultValue = toGregorian(givenDefault);
  const min = toGregorian(givenMin);
  const max = toGregorian(givenMax);
  const [value, setControlledValue] = useControlledState(valueProp, defaultValue ?? null, onChange);
  const [appChanges, give] = useAppChanges(value?.toString() ?? '');
  const setValue = (date: CalendarDate | null) => {
    give(date?.toString() ?? '');
    setControlledValue(date);
  };
  // A typed text can be read while a calendar is open (the app lets a refused date in, say, or the
  // field be edited again): its date takes the place of one picked before it.
  const [typedChanges, setTypedChanges] = useState(0);
  const typed = (date: CalendarDate | null) => {
    setTypedChanges((count) => count + 1);
    setValue(date);
  };
  const inputHandle = useRef<DateInputHandle>(null);
  const pick = (date: CalendarDate | null) => {
    inputHandle.current?.picked();
    setValue(date);
  };
  const overlay = useOverlayTriggerState({ isOpen: open, defaultOpen, onOpenChange });
  const fieldRef = useRootRef(ref, directionRef);
  const popoverRef = useRef<HTMLDivElement>(null);
  // M3: "On compact breakpoints … a full-screen modal date picker is recommended". Below
  // 600px the docked calendar's header was cut off and its day targets overlapped.
  const compact = useMediaQuery(COMPACT_WINDOW);
  usePreloadOnIntent(fieldRef, compactDialog.preload, compact);
  // Mounted from the first open on, so it can play its exit; the module is usually in by
  // then, and if not it opens as it arrives, taking focus as it would have.
  const [compactOpened, setCompactOpened] = useState(compact && overlay.isOpen);
  if (compact && overlay.isOpen && !compactOpened) setCompactOpened(true);
  // A failed load closes the dialog, rather than leaving it open over nothing; its next open
  // tries again.
  const compactIn =
    useLoaded(
      compactDialog,
      compact && overlay.isOpen,
      closeOnLoadError('DateField', overlay.close),
    ) !== undefined;
  // Open with nothing in the page yet: Escape, a press outside the field and focus leaving it
  // close the dialog, so its code coming in opens nothing.
  useDismissWhileLoading(fieldRef, compact && overlay.isOpen && !compactIn, overlay.close, {
    // Typing in the text box moves on too: the full-screen dialog would cover it.
    closeOnInput: true,
  });
  const {
    root: rootClassName,
    calendar,
    menuButton,
    weekday,
    day,
    item,
    ...fieldClassNames
  } = classNames ?? {};
  return (
    <>
      <DateInput
        ref={fieldRef}
        inputRef={inputRef}
        label={label}
        value={value}
        defaultValue={defaultValue}
        onCommit={typed}
        onRefuse={() => typed(null)}
        onReset={() => {
          // As a native input: a controlled value is the app's, and stays.
          const isDefault = value?.toString() === defaultValue?.toString();
          if (valueProp === undefined && !isDefault) setControlledValue(defaultValue ?? null);
        }}
        handleRef={inputHandle}
        onInvalidChange={onInvalidChange}
        min={min}
        max={max}
        isDateUnavailable={isDateUnavailable}
        yearRange={yearRange}
        labels={labels}
        supportingText={supportingText}
        invalid={invalid}
        errorMessage={errorMessage}
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        name={name}
        id={id}
        autoComplete={autoComplete}
        dateOrder={dateOrder}
        style={style}
        data={data}
        className={cn(rootClassName, className)}
        classNames={fieldClassNames}
        density={density}
        trailingIcon={
          <IconButton
            variant="standard"
            icon={calendarIcon ?? <CalendarIcon />}
            aria-label={labels.openCalendar ?? 'Open calendar'}
            aria-haspopup="dialog"
            aria-expanded={overlay.isOpen}
            disabled={disabled || readOnly}
            onPress={overlay.open}
          />
        }
      />
      {compact ? (
        compactOpened && (
          <compactDialog.Component
            open={overlay.isOpen}
            onOpenChange={overlay.setOpen}
            value={value}
            appChanges={appChanges}
            onCommit={pick}
            closeOnBack={closeOnBack}
            min={min}
            max={max}
            isDateUnavailable={isDateUnavailable}
            yearRange={yearRange}
            dateOrder={dateOrder}
            labels={labels}
            classNames={{ calendar, menuButton, weekday, day, item }}
          />
        )
      ) : (
        <OptionPopover
          state={overlay}
          triggerRef={fieldRef}
          popoverRef={popoverRef}
          closeOnBack={closeOnBack}
        >
          <GregorianLocale>
            <DockedCalendar
              value={value}
              restart={appChanges + typedChanges}
              onCommit={(date) => {
                pick(date);
                overlay.close();
              }}
              onCancel={overlay.close}
              min={min}
              max={max}
              isDateUnavailable={isDateUnavailable}
              yearRange={yearRange}
              labels={labels}
              className={calendar}
              classNames={{ menuButton, weekday, day, item }}
            />
          </GregorianLocale>
        </OptionPopover>
      )}
    </>
  );
}

type View = 'days' | 'months' | 'years';

/** The dropdown calendar of a {@link DateField}. */
function DockedCalendar({
  value,
  restart,
  onCommit,
  onCancel,
  min: minValue,
  max: maxValue,
  isDateUnavailable,
  yearRange,
  labels,
  className,
  classNames,
}: {
  value: CalendarDate | null;
  /** Changes as another value takes the place of what is picked. */
  restart: number;
  onCommit: (date: CalendarDate | null) => void;
  onCancel: () => void;
  min: DateValue | undefined;
  max: DateValue | undefined;
  isDateUnavailable: ((date: DateValue) => boolean) | undefined;
  yearRange: [number, number];
  labels: Partial<DateFieldLabels>;
  className: string | undefined;
  classNames: Pick<DateFieldClassNames, 'menuButton' | 'weekday' | 'day' | 'item'>;
}) {
  const { locale } = useLocale();
  const [draft, setDraft, isPicked] = useDraft(value, restart);
  const state = useCalendarState({
    value: draft,
    onChange: (date) => setDraft(date as CalendarDate),
    minValue,
    maxValue,
    isDateUnavailable,
    autoFocus: true,
    locale,
    createCalendar: createGregorianCalendar,
  });
  // Another date in the field: its month, and its day for Enter to save, not the one before.
  const fieldDate = isPicked ? null : draft;
  const [shownDate, setShownDate] = useState(fieldDate);
  if (String(fieldDate) !== String(shownDate)) {
    setShownDate(fieldDate);
    if (fieldDate) state.setFocusedDate(fieldDate);
  }
  const { calendarProps, prevButtonProps, nextButtonProps } = useCalendar({}, state);
  const panelRef = useRef<HTMLDivElement>(null);
  const { dialogProps } = useDialog({ 'aria-label': labels.calendar ?? 'Choose a date' }, panelRef);
  const [view, setView] = useState<View>('days');
  const [focusList, setFocusList] = useState(false);
  const monthRef = useRef<HTMLButtonElement>(null);
  const yearRef = useRef<HTMLButtonElement>(null);
  const styles = dockedDatePickerStyles();
  const grid = datePickerStyles({ docked: true });
  const { swipeProps, slideKey, slideDirection } = useMonthSwipe(state);
  const shortMonth = usePageDateFormatter({ month: 'short' });
  const longMonth = usePageDateFormatter({ month: 'long' });
  const yearFormat = usePageDateFormatter({ year: 'numeric' });
  const digits = usePageNumberFormatter({ useGrouping: false });
  const shown = state.focusedDate;
  const at = (date: CalendarDate) => date.toDate(getLocalTimeZone());
  const min = minValue ? toCalendarDate(minValue) : undefined;
  const max = maxValue ? toCalendarDate(maxValue) : undefined;
  const firstYear = Math.max(yearRange[0], min?.year ?? -Infinity);
  const lastYear = Math.min(yearRange[1], max?.year ?? Infinity);
  const openYear = openingYear(shown.year, yearRange, min, max);

  const openList = (next: View, byKeyboard: boolean) => {
    setFocusList(byKeyboard);
    setView(view === next ? 'days' : next);
  };
  const pick = (date: CalendarDate, menu: View) => {
    state.setFocusedDate(date);
    setView('days');
    (menu === 'months' ? monthRef : yearRef).current?.focus();
  };
  const onKeyDownCapture = usePickerKeys(state, {
    onConfirm: () => onCommit(state.focusedDate),
    onMonthMenu: () => openList('months', true),
    onYearMenu: () => openList('years', true),
  });
  const monthOutside = (month: number) => {
    const date = shown.set({ month, day: 1 });
    const last = date.add({ months: 1 }).subtract({ days: 1 });
    return (
      (max !== undefined && date.compare(max) > 0) || (min !== undefined && last.compare(min) < 0)
    );
  };

  return (
    <div
      {...dialogProps}
      ref={panelRef}
      onKeyDownCapture={onKeyDownCapture}
      // The modal set's container colour paints the panel too (date-picker-tokens.ts).
      data-tokens="md-comp-date-picker-modal"
      data-view={view}
      className={styles.panel({ class: className })}
    >
      <div {...calendarProps} className={styles.calendar()}>
        <div className={styles.header()}>
          <div className={styles.group()}>
            <ShortcutIconButton
              icon={<ChevronLeftIcon />}
              label={labels.previousMonth ?? 'Previous month'}
              tooltip={labels.previousMonthTooltip ?? 'Previous month (Page Up)'}
              onPress={prevButtonProps.onPress as () => void}
              disabled={view !== 'days' || prevButtonProps.isDisabled}
            />
            <MenuButton
              buttonRef={monthRef}
              label={`${longMonth.format(at(shown))}, ${labels.chooseMonth ?? 'Choose a month'}`}
              tooltip={labels.monthMenuTooltip ?? 'Choose a month (Shift+M)'}
              open={view === 'months'}
              disabled={view === 'years'}
              styles={styles}
              className={classNames.menuButton}
              onPress={() => openList('months', false)}
            >
              {shortMonth.format(at(shown))}
            </MenuButton>
            <ShortcutIconButton
              icon={<ChevronRightIcon />}
              label={labels.nextMonth ?? 'Next month'}
              tooltip={labels.nextMonthTooltip ?? 'Next month (Page Down)'}
              onPress={nextButtonProps.onPress as () => void}
              disabled={view !== 'days' || nextButtonProps.isDisabled}
            />
          </div>
          <div className={styles.group()}>
            <ShortcutIconButton
              icon={<ChevronLeftIcon />}
              label={labels.previousYear ?? 'Previous year'}
              tooltip={labels.previousYearTooltip ?? 'Previous year (Shift+Page Up)'}
              onPress={() => state.setFocusedDate(shown.subtract({ years: 1 }))}
              disabled={view !== 'days' || shown.year <= firstYear}
            />
            <MenuButton
              buttonRef={yearRef}
              label={`${yearFormat.format(at(shown))}, ${labels.chooseYear ?? 'Choose a year'}`}
              tooltip={labels.yearMenuTooltip ?? 'Choose a year (Shift+Y)'}
              open={view === 'years'}
              disabled={view === 'months'}
              styles={styles}
              className={classNames.menuButton}
              onPress={() => openList('years', false)}
            >
              {yearFormat.format(at(shown))}
            </MenuButton>
            <ShortcutIconButton
              icon={<ChevronRightIcon />}
              label={labels.nextYear ?? 'Next year'}
              tooltip={labels.nextYearTooltip ?? 'Next year (Shift+Page Down)'}
              onPress={() => state.setFocusedDate(shown.add({ years: 1 }))}
              disabled={view !== 'days' || shown.year >= lastYear}
            />
          </div>
        </div>
        {view === 'days' && (
          <div {...swipeProps} className={grid.swipe({ class: styles.view() })}>
            <div key={slideKey} data-direction={slideDirection} className={grid.slide()}>
              <CalendarGrid state={state} styles={grid} classNames={classNames} />
            </div>
          </div>
        )}
        {view === 'months' && (
          <ChoiceList label={labels.monthList ?? 'Month'} autoFocus={focusList} styles={styles}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => (
              <ChoiceButton
                key={month}
                selected={month === shown.month}
                disabled={monthOutside(month)}
                steps={LIST_STEPS}
                className={styles.item({ class: classNames.item })}
                onPick={() => pick(shown.set({ month }), 'months')}
              >
                <Check selected={month === shown.month} styles={styles} />
                {longMonth.format(at(shown.set({ month, day: 1 })))}
              </ChoiceButton>
            ))}
          </ChoiceList>
        )}
        {view === 'years' && (
          <ChoiceList label={labels.yearList ?? 'Year'} autoFocus={focusList} styles={styles}>
            {Array.from(
              { length: yearRange[1] - yearRange[0] + 1 },
              (_, i) => yearRange[0] + i,
            ).map((year) => (
              <ChoiceButton
                key={year}
                selected={year === shown.year}
                tabStop={year === openYear}
                disabled={year < firstYear || year > lastYear}
                steps={LIST_STEPS}
                className={styles.item({ class: classNames.item })}
                onPick={() => pick(shown.set({ year }), 'years')}
              >
                <Check selected={year === shown.year} styles={styles} />
                {digits.format(year)}
              </ChoiceButton>
            ))}
          </ChoiceList>
        )}
      </div>
      <div className={styles.actions()}>
        <Button variant="text" onPress={onCancel}>
          {labels.cancel ?? 'Cancel'}
        </Button>
        <Button variant="text" onPress={() => onCommit(draft)}>
          {labels.ok ?? 'OK'}
        </Button>
      </div>
    </div>
  );
}

/** One option per row. */
const LIST_STEPS = { ArrowUp: -1, ArrowDown: 1 };

function MenuButton({
  buttonRef,
  label,
  tooltip,
  open,
  disabled,
  styles,
  className,
  onPress,
  children,
}: {
  buttonRef: Ref<HTMLButtonElement>;
  label: string;
  tooltip: string;
  open: boolean;
  disabled: boolean;
  styles: ReturnType<typeof dockedDatePickerStyles>;
  className: string | undefined;
  onPress: () => void;
  children: string;
}) {
  return (
    <TooltipTrigger>
      <Button
        ref={buttonRef}
        variant="text"
        aria-label={label}
        aria-expanded={open}
        // M3 menus: while its list is open the button looks the same, plus a pressed state.
        data-menu-open={open || undefined}
        disabled={disabled}
        onPress={onPress}
        className={styles.menuButton({ class: className })}
      >
        {/* The drop-down arrow trails the label here, which Button's one leading icon can't do. */}
        <span className="inline-flex items-center gap-[8px]">
          {children}
          <span aria-hidden="true" className="inline-flex size-[20px] items-center justify-center">
            <span data-open={open || undefined} className={styles.menuIcon()}>
              <ArrowDropDownIcon />
            </span>
          </span>
        </span>
      </Button>
      <LazyTooltip>{tooltip}</LazyTooltip>
    </TooltipTrigger>
  );
}

function ChoiceList({
  label,
  autoFocus,
  styles,
  children,
}: {
  label: string;
  autoFocus: boolean;
  styles: ReturnType<typeof dockedDatePickerStyles>;
  children: ReactNode;
}) {
  const listRef = useOpenOnTabStop(autoFocus);
  return (
    <div ref={listRef} role="radiogroup" aria-label={label} className={styles.list()}>
      {children}
    </div>
  );
}

function Check({
  selected,
  styles,
}: {
  selected: boolean;
  styles: ReturnType<typeof dockedDatePickerStyles>;
}) {
  return <span className={styles.check()}>{selected && <CheckIcon />}</span>;
}
