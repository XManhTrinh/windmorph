'use client';

import { toCalendarDate, type CalendarDate, type DateValue } from '@internationalized/date';
import {
  useContext,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from 'react';
import { mergeRefs, useObjectRef } from 'react-aria';
import { usePageLocale } from '../../primitives/use-page-locale';
import type { Density } from '../../tokens/density';
import { isInputMethodKey } from '../../utils/input-method';
import { useFormReset } from '../../utils/use-form-reset';
import { useInvalidChange } from '../../utils/use-invalid-change';
import { useReadAgain } from '../../utils/use-read-again';
import { useReadOnLeave } from '../../utils/use-read-on-leave';
import { withHint } from '../../utils/with-hint';
import { InputOverlayContext } from '../text-field/input-overlay-context';
import { TextField, type TextFieldClassNames } from '../text-field/TextField';
import { useDateOrder } from '../locale/date-order-context';
import { dateFormat, parseDate, withoutSuffix, YEAR_RANGE, type DateOrder } from './date-format';
import { dateInputStyles } from './date-picker-styles';
import { formatTypedDate, hintParts, remainingHint } from './date-typing';
import { PickerDialogContext } from './picker-dialog-context';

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

/** What a {@link DateInput}'s own component tells it, of what isn't typed in it. */
export interface DateInputHandle {
  /**
   * A date is picked, not typed, or none: an edit too, which ends a reset. The text is written
   * from the value there is then, also when that is the same as before (an app that kept its date
   * as the field refused a text).
   */
  picked: () => void;
  /**
   * What is typed beside it (a range's other end) moves its value to `date`: a text it refuses
   * stays, with its error, for the person to correct.
   */
  moved: (date: CalendarDate) => void;
}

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
   * The form the field is in is reset, or `defaultValue` changes after that with no edit between:
   * a value of the field's own goes back to its default.
   */
  onReset?: () => void;
  /** What the field's own component tells it: a date picked beside it, or moved by a range's end. */
  handleRef?: Ref<DateInputHandle> | undefined;
  /** The default `onReset` goes back to. */
  defaultValue?: CalendarDate | null | undefined;
  /**
   * The text the field holds was refused, or stopped being: called with `true` and the reason
   * when a commit refuses it, and with `false` and `null` when a commit, the calendar or a
   * reset leaves it valid again. It says what `onCommit` and `onRefuse` can't for a field that
   * held no date.
   */
  onInvalidChange?: (invalid: boolean, reason: DateInvalidReason | null) => void;
  /**
   * The same news for a picker that answers for its fields together: the reason, or `null`, before
   * the page is painted, so the fields' changes in one update are one change of the picker's.
   */
  onRefusalChange?: (reason: DateInvalidReason | null) => void;
  /**
   * Whether an emptied field gives up its date. `false` for a picker that keeps it: the empty
   * field is then refused as not a date, since it doesn't show the one there is.
   * @default true
   */
  clearable?: boolean;
  min?: DateValue | undefined;
  max?: DateValue | undefined;
  isDateUnavailable?: ((date: DateValue) => boolean) | undefined;
  /** The calendar's first and last years, which tell what eight digits alone stand for. */
  yearRange?: [number, number] | undefined;
  labels?: Partial<DateInputLabels> | undefined;
  /** Replaces the format hint below the field. */
  supportingText?: ReactNode;
  trailingIcon?: ReactNode;
  required?: boolean | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  name?: string | undefined;
  id?: string | undefined;
  /** The order the date is typed and written in. @default the `LocaleProvider`'s, or the locale's */
  dateOrder?: DateOrder | undefined;
  /** The `<input>`'s `autocomplete`. @default "off" */
  autoComplete?: string | undefined;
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
 * A typed date: an outlined text field that adds the locale's separators as the digits are
 * typed (as Material's own date input does), shows the rest of the format after them, still
 * reads dashes, spaces, slashes, dots or commas typed between the parts and an optional leading
 * zero, reformats on Enter or blur, shows the locale's format below as its helper text, and
 * says in the supporting text why a date can't be used.
 */
export function DateInput({
  label,
  value,
  onCommit,
  onEnter,
  onRefuse,
  onReset,
  handleRef,
  defaultValue,
  onInvalidChange,
  onRefusalChange,
  clearable = true,
  min: minValue,
  max: maxValue,
  isDateUnavailable,
  yearRange = YEAR_RANGE,
  labels = {},
  supportingText,
  trailingIcon,
  required,
  disabled,
  readOnly,
  name,
  id,
  dateOrder: dateOrderProp,
  autoComplete = 'off',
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
  const providedOrder = useDateOrder();
  const dateOrder = dateOrderProp ?? providedOrder;
  const format = dateFormat(locale, dateOrder);
  const hint = labels.dateFormatHint ?? format.hint;
  const show = (date: CalendarDate | null) => (date ? format.format(date) : '');
  const [text, setText] = useState(() => show(value));
  const [error, setError] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  // Where the caret goes once the formatted text is in: a new object for each edit, so the
  // caret is placed even when formatting gave back the text there was.
  const [caret, setCaret] = useState<{ at: number } | null>(null);
  // Why the last commit refused the text, until a commit, the calendar or a reset leaves it
  // valid. The error under the field goes as soon as the person types again; this stays, since
  // the text is still not a date the app can use.
  const [refusal, setRefusal] = useState<DateInvalidReason | null>(null);
  // A field nobody can edit has nothing to put right: it keeps what it refused, and says so again
  // once it can be edited.
  const isEditable = !disabled && !readOnly;
  // Nor does a text it hasn't read yet, typed just before that.
  const [isUnread, setUnread] = useState(false);
  const typedRef = useRef(false);
  const isRead = isEditable && !isUnread;
  const shownRefusal = isRead ? refusal : null;
  const shownError = isRead ? error : null;
  useInvalidChange(shownRefusal, onInvalidChange);
  useLayoutEffect(() => onRefusalChange?.(shownRefusal), [shownRefusal, onRefusalChange]);
  // A new value from outside (the calendar, a reset) replaces what is typed. So does a new
  // order, or a new locale (the browser's replacing the server's after hydration, or the app's changing),
  // since the text is read in the locale's order: left as it was, 03/05 would turn from
  // March into May on the next blur.
  const key = `${value?.toString() ?? ''}|${locale}|${dateOrder ?? ''}`;
  const [shown, setShown] = useState(key);
  // The key the value takes when the app answers `onRefuse` with `null`: that change isn't the
  // app's, so a refused text and its error stay for the person to correct.
  const [refusedKey, setRefusedKey] = useState<string | null>(null);
  // As much for the key a range's other end moves it to. An app may give that range later (in a
  // transition), so it's kept until the value changes or a date is typed here.
  const [movedKey, setMovedKey] = useState<string | null>(null);
  if (key !== shown) {
    setShown(key);
    setRefusedKey(null);
    setMovedKey(null);
    if ((key !== refusedKey && key !== movedKey) || refusal === null) {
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

  const formatError = withHint(labels.invalidDate ?? 'Enter a date as {hint}', hint);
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

  const read = (typed: string) =>
    parseDate(withoutSuffix(typed, format.suffix), format.order, undefined, yearRange);

  /**
   * Reads the text (the field's, or `typed` before it's in the state); returns the date (or
   * `null` when empty), or `undefined` when unusable.
   */
  const commit = (typed: string = text): CalendarDate | null | undefined => {
    if (!isEditable) return value;
    typedRef.current = false;
    // Unchanged text needs no reading: it's the date the field was given, which may lie outside
    // the limits (an earlier booking), and only what is typed is refused.
    if (value && typed === show(value)) {
      setError(null);
      setRefusal(null);
      return value;
    }
    if (typed.trim() === '' && (clearable || !value)) {
      setText(typed);
      setError(null);
      setRefusal(null);
      if (value) onCommit(null);
      return null;
    }
    const date = read(typed);
    const refused = date ? problem(date) : { reason: 'format' as const, message: formatError };
    if (!date || refused) {
      setError(refused?.message ?? null);
      setRefusal(refused?.reason ?? null);
      // The field shows an error for the text, so it holds no date: the app is told, as when
      // the text is cleared, and never keeps the earlier one.
      setText(typed);
      if (value && onRefuse) {
        setRefusedKey(`|${locale}|${dateOrder ?? ''}`);
        onRefuse();
      }
      return undefined;
    }
    setError(null);
    setRefusal(null);
    setMovedKey(null);
    setText(format.format(date));
    if (date.toString() !== value?.toString()) onCommit(date);
    return date;
  };

  // Text a browser's autofill put in (`autocomplete="bday"`): it comes with no Enter and no
  // blur, so it's committed as it arrives, through the same checks as a typed date. Told apart
  // from typing by its `input` event, which has no `inputType` of typing (Chrome and Firefox
  // send none, Safari `insertReplacementText`). The text box's own listener runs before React's
  // `onChange`, which reads the mark.
  const autofilled = useRef(false);
  const [inputElement, setInputElement] = useState<HTMLInputElement | null>(null);
  const fieldInputRef = useMemo(
    () =>
      mergeRefs<HTMLInputElement | HTMLTextAreaElement>(inputRef, (element) => {
        setInputElement(element instanceof HTMLInputElement ? element : null);
      }),
    [inputRef],
  );
  const inputBox = useObjectRef(fieldInputRef);
  // The text a refusal kept goes too, though the value it left (`null`) may not move: the text is
  // written again from the value there is then.
  const resetRef = useRef(false);
  const { resetting, edited } = useFormReset(
    inputBox,
    () => {
      resetRef.current = true;
      onReset?.();
      setShown('');
      setMovedKey(null);
    },
    value,
    defaultValue,
  );
  useImperativeHandle(
    handleRef,
    () => ({
      picked: () => {
        edited();
        setShown('');
        setMovedKey(null);
      },
      moved: (date) => setMovedKey(`${date.toString()}|${locale}|${dateOrder ?? ''}`),
    }),
    [edited, locale, dateOrder],
  );
  useReadAgain(
    // The error goes as the person types on.
    shownError !== null && (refusal === 'outOfRange' || refusal === 'unavailable'),
    () => {
      const date = read(text);
      if (!date) return;
      const refused = problem(date);
      if (!refused) {
        commit();
      } else if (refused.reason !== refusal) {
        setError(refused.message);
        setRefusal(refused.reason);
      }
    },
    resetting,
    resetRef,
  );
  // A dialog's own Save (and Enter) asks the field first: a text it refuses, or none while the
  // picker keeps the date there was, would save a date the field doesn't show.
  const dialog = useContext(PickerDialogContext);
  const { commitRef, onLeave } = useReadOnLeave(
    inputBox,
    commit,
    { isEditable, isUnread, setUnread, typedRef },
    resetting,
  );
  useEffect(
    () =>
      dialog?.addCheck(() => {
        // Disabled by a `<fieldset>` too, which only the page knows.
        if (inputBox.current?.matches(':disabled')) return true;
        if (commitRef.current() !== undefined) return true;
        inputBox.current?.focus();
        return false;
      }),
    [dialog, inputBox, commitRef],
  );
  // The edit's `inputType` (a Backspace, a paste, typing), read by the formatting below, and
  // whether an IME is composing, which is left alone until it's done.
  const inputType = useRef<string | undefined>(undefined);
  const composing = useRef(false);
  // The text a composition began with: the edit it makes is told from that once it's done.
  const beforeComposing = useRef<string | null>(null);
  useEffect(() => {
    if (!inputElement) return;
    const onInput = (event: Event) => {
      const type = (event as Partial<InputEvent>).inputType;
      inputType.current = type;
      composing.current = (event as Partial<InputEvent>).isComposing === true;
      if (autoComplete !== 'off') {
        autofilled.current = !type || type === 'insertReplacementText';
      }
    };
    inputElement.addEventListener('input', onInput);
    return () => inputElement.removeEventListener('input', onInput);
  }, [inputElement, autoComplete]);

  // The text so far, while it's digits typed one after another with nothing else between them.
  const digitsAlone = useRef<string | null>(null);

  /** Formats the text as it's typed (`date-typing.ts`) and keeps the caret among its digits. */
  const type = (next: string) => {
    const at = inputElement?.selectionStart ?? next.length;
    if (composing.current) {
      beforeComposing.current ??= text;
      setText(next);
      return;
    }
    const previous = beforeComposing.current ?? text;
    beforeComposing.current = null;
    const typed = formatTypedDate(
      {
        previous,
        next,
        caret: at,
        inputType: inputType.current,
        digitsAlone: previous === digitsAlone.current,
      },
      format.order,
      format.separators,
      format.suffix,
      yearRange,
    );
    inputType.current = undefined;
    digitsAlone.current = typed.digitsAlone ? typed.text : null;
    setText(typed.text);
    setCaret({ at: typed.caret });
  };
  // A composition (an IME, some phone keyboards) is formatted once it ends.
  const latestType = useRef(type);
  useEffect(() => {
    latestType.current = type;
  });
  useEffect(() => {
    if (!inputElement) return;
    const onCompositionEnd = () => {
      composing.current = false;
      // Its last step may have added or taken digits: the two texts tell which.
      inputType.current = undefined;
      latestType.current(inputElement.value);
    };
    inputElement.addEventListener('compositionend', onCompositionEnd);
    return () => inputElement.removeEventListener('compositionend', onCompositionEnd);
  }, [inputElement]);
  useLayoutEffect(() => {
    if (!caret || !inputElement || inputElement !== document.activeElement) return;
    inputElement.setSelectionRange(caret.at, caret.at);
  }, [caret, inputElement]);

  // The rest of the format after the typed digits ("27/" then "MM/YYYY"), in the placeholder's
  // colour while the field has focus. Hidden from screen readers, which have the format in the
  // field's description.
  const rest = focused ? remainingHint(text, format.order, format.separators, hintParts(hint)) : '';
  const restRef = useRef<HTMLSpanElement>(null);
  // The input's text ends where the overlay's copy of it does, also when both are aligned to
  // the right (right to left): there the input keeps the rest's width free after its text. On
  // the left the text needs no room after it, and a narrow field has none to spare.
  useLayoutEffect(() => {
    if (!inputElement) return;
    const atRight = ['right', 'end'].includes(getComputedStyle(inputElement).textAlign);
    const width = rest && atRight ? (restRef.current?.getBoundingClientRect().width ?? 0) : 0;
    if (width) inputElement.style.setProperty('padding-right', `${width}px`);
    else inputElement.style.removeProperty('padding-right');
  }, [rest, text, inputElement]);
  const styles = dateInputStyles();

  const overlay = {
    content: rest ? (
      <span className={styles.overlay()}>
        <span className={styles.typed()}>{text}</span>
        <span ref={restRef} data-slot="format-rest">
          {rest}
        </span>
      </span>
    ) : null,
  };

  return (
    <InputOverlayContext value={overlay}>
      <TextField
        {...data}
        {...(id !== undefined && { id })}
        ref={ref}
        style={style}
        inputRef={inputBox}
        variant="outlined"
        {...(density !== undefined && { density })}
        label={label}
        value={text}
        onChange={(next) => {
          if (resetting.current) return;
          if (autofilled.current) {
            autofilled.current = false;
            commit(next);
            return;
          }
          typedRef.current = true;
          type(next);
          if (error) setError(null);
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          onLeave();
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || isInputMethodKey(event)) {
            event.continuePropagation();
            return;
          }
          const date = commit();
          if (date !== undefined) onEnter?.(date);
        }}
        placeholder={hint}
        supportingText={supportingText ?? hint}
        invalid={invalid || shownError !== null}
        errorMessage={shownError ?? errorMessage}
        inputMode="decimal"
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        name={name}
        trailingIcon={trailingIcon}
        className={className}
        classNames={{ ...classNames, input: styles.input({ class: classNames?.input }) }}
      />
    </InputOverlayContext>
  );
}
