'use client';

import { toCalendarDate, type CalendarDate, type DateValue } from '@internationalized/date';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import { usePageLocale } from '../../primitives/use-page-locale';
import type { Density } from '../../tokens/density';
import { withHint } from '../../utils/with-hint';
import { TextField, type TextFieldClassNames } from '../text-field/TextField';
import { dateFormat, parseDate } from './date-format';

/** Words of a typed date field, for localisation. */
export interface DateInputLabels {
  /**
   * The format hint shown below the field and as its placeholder.
   * @default the locale's format, such as "MM/DD/YYYY" in en-US
   */
  dateFormatHint: string;
  /**
   * Error when the text isn't a date; `{hint}` is replaced by the format, in your words too.
   * @default "Enter a date as {hint}"
   */
  invalidDate: string;
  /** Error for a date before `min` or after `max`. @default "Date out of range" */
  dateOutOfRange: string;
  /** Error for a date `isDateUnavailable` turns away. @default "Date not available" */
  dateUnavailable: string;
}

/**
 * Why a typed field refuses its text: `format` (not a date), `outOfRange` (before `min` or after
 * `max`) or `unavailable` (`isDateUnavailable` turns it away).
 */
export type DateInvalidReason = 'format' | 'outOfRange' | 'unavailable';

export interface DateInputProps {
  label: ReactNode;
  value: CalendarDate | null;
  /** A date was typed and committed (Enter or leaving the field); `null` when cleared. */
  onCommit: (value: CalendarDate | null) => void;
  /** Enter was pressed and the text is a valid date (or empty). */
  onEnter?: (value: CalendarDate | null) => void;
  /**
   * The text was committed and the field refuses it (not a date, out of range, unavailable) while
   * it holds a date: the value should become `null`. The text and its error stay.
   */
  onRefuse?: () => void;
  /**
   * The text the field holds was refused, or stopped being: called with `true` and the reason
   * when a commit refuses it, and with `false` and `null` when a commit, the calendar or a
   * reset leaves it valid again. It says what `onCommit` and `onRefuse` can't for a field that
   * held no date.
   */
  onInvalidChange?: (invalid: boolean, reason: DateInvalidReason | null) => void;
  min?: DateValue | undefined;
  max?: DateValue | undefined;
  isDateUnavailable?: ((date: DateValue) => boolean) | undefined;
  labels?: Partial<DateInputLabels> | undefined;
  /** Replaces the format hint below the field. */
  supportingText?: ReactNode;
  trailingIcon?: ReactNode;
  required?: boolean | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  name?: string | undefined;
  id?: string | undefined;
  autoFocus?: boolean | undefined;
  invalid?: boolean | undefined;
  errorMessage?: ReactNode;
  className?: string | undefined;
  style?: CSSProperties | undefined;
  /** `data-*` attributes for the root. */
  data?: Record<string, unknown> | undefined;
  classNames?: TextFieldClassNames | undefined;
  /** The field's own density; left out, it inherits the theme's. */
  density?: Density | undefined;
  ref?: Ref<HTMLDivElement> | undefined;
  inputRef?: Ref<HTMLInputElement> | undefined;
}

/**
 * A typed date, as the M3 date input asks: an outlined text field with no input mask that
 * reads dashes, spaces, slashes or dots between the parts and an optional leading zero,
 * reformats on Enter or blur, shows the locale's format below as its helper text, and
 * says in the supporting text why a date can't be used.
 */
export function DateInput({
  label,
  value,
  onCommit,
  onEnter,
  onRefuse,
  onInvalidChange,
  min: minValue,
  max: maxValue,
  isDateUnavailable,
  labels = {},
  supportingText,
  trailingIcon,
  required,
  disabled,
  readOnly,
  name,
  id,
  autoFocus,
  invalid,
  errorMessage,
  className,
  style,
  data,
  classNames,
  density,
  ref,
  inputRef,
}: DateInputProps) {
  // The page's: in a region laid out the other way React Aria's is the locale in another script,
  // which writes `en-GB`'s dates as plain `en`'s, month first.
  const locale = usePageLocale();
  const format = dateFormat(locale);
  const hint = labels.dateFormatHint ?? format.hint;
  const show = (date: CalendarDate | null) => (date ? format.format(date) : '');
  const [text, setText] = useState(() => show(value));
  const [error, setError] = useState<string | null>(null);
  // Why the last commit refused the text, until a commit, the calendar or a reset leaves it
  // valid. The error under the field goes as soon as the person types again; this stays, since
  // the text is still not a date the app can use.
  const [refusal, setRefusal] = useState<DateInvalidReason | null>(null);
  const told = useRef<DateInvalidReason | null>(null);
  const callback = useRef(onInvalidChange);
  useEffect(() => {
    callback.current = onInvalidChange;
  });
  useEffect(() => {
    if (told.current === refusal) return;
    told.current = refusal;
    callback.current?.(refusal !== null, refusal);
  }, [refusal]);
  // A new value from outside (the calendar, a reset) replaces what is typed. So does a new
  // locale (the browser's replacing the server's after hydration, or the app's changing),
  // since the text is read in the locale's order: left as it was, 03/05 would turn from
  // March into May on the next blur.
  const key = `${value?.toString() ?? ''}|${locale}`;
  const [shown, setShown] = useState(key);
  // The key the value takes when the app answers `onRefuse` with `null`: that change is the
  // field's own, so what is typed and its error stay for the person to correct.
  const [refusedKey, setRefusedKey] = useState<string | null>(null);
  if (key !== shown) {
    setShown(key);
    setRefusedKey(null);
    if (key !== refusedKey) {
      setText(show(value));
      setError(null);
      setRefusal(null);
    }
  } else if (refusedKey !== null) {
    // The app answers in the same update as the refusal, so the render after it shows the
    // answer. A value that didn't move is an app keeping its date: the mark goes, and a later
    // `null` (a form's reset) is the app's own and empties the field.
    setRefusedKey(null);
  }

  const problem = (date: CalendarDate): { reason: DateInvalidReason; message: string } | null => {
    const min = minValue && toCalendarDate(minValue);
    const max = maxValue && toCalendarDate(maxValue);
    if ((min && date.compare(min) < 0) || (max && date.compare(max) > 0)) {
      return { reason: 'outOfRange', message: labels.dateOutOfRange ?? 'Date out of range' };
    }
    if (isDateUnavailable?.(date)) {
      return { reason: 'unavailable', message: labels.dateUnavailable ?? 'Date not available' };
    }
    return null;
  };

  /** Reads the text; returns the date (or `null` when empty), or `undefined` when unusable. */
  const commit = (): CalendarDate | null | undefined => {
    if (text.trim() === '') {
      setError(null);
      setRefusal(null);
      if (value) onCommit(null);
      return null;
    }
    const date = parseDate(text, format.order);
    const refused = date
      ? problem(date)
      : {
          reason: 'format' as const,
          message: withHint(labels.invalidDate ?? 'Enter a date as {hint}', hint),
        };
    if (!date || refused) {
      setError(refused?.message ?? null);
      setRefusal(refused?.reason ?? null);
      // The field shows an error for the text, so it holds no date: the app is told, as when
      // the text is cleared, and never keeps the earlier one.
      if (value && onRefuse) {
        setRefusedKey(`|${locale}`);
        onRefuse();
      }
      return undefined;
    }
    setError(null);
    setRefusal(null);
    setText(format.format(date));
    if (date.toString() !== value?.toString()) onCommit(date);
    return date;
  };

  return (
    <TextField
      {...data}
      {...(id !== undefined && { id })}
      ref={ref}
      style={style}
      inputRef={inputRef as Ref<HTMLInputElement | HTMLTextAreaElement>}
      variant="outlined"
      {...(density !== undefined && { density })}
      label={label}
      value={text}
      onChange={(next) => {
        setText(next);
        if (error) setError(null);
      }}
      onBlur={() => commit()}
      onKeyDown={(event) => {
        if (event.key !== 'Enter') {
          event.continuePropagation();
          return;
        }
        const date = commit();
        if (date !== undefined) onEnter?.(date);
      }}
      placeholder={hint}
      supportingText={supportingText ?? hint}
      invalid={invalid || error !== null}
      errorMessage={error ?? errorMessage}
      inputMode="decimal"
      autoComplete="off"
      autoFocus={autoFocus}
      required={required}
      disabled={disabled}
      readOnly={readOnly}
      name={name}
      trailingIcon={trailingIcon}
      className={className}
      classNames={classNames}
    />
  );
}
