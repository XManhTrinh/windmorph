'use client';

import type { Time } from '@internationalized/date';
import {
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type AriaAttributes,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import { useObjectRef } from 'react-aria';
import { useOverlayTriggerState } from 'react-stately';
import { useControlledState } from 'react-stately/useControlledState';
import { useLabels } from '../labels/use-labels';
import { DomDirectionLocale } from '../../primitives/DomDirectionLocale';
import { usePageLocale } from '../../primitives/use-page-locale';
import { useRootRef } from '../../primitives/use-root-ref';
import type { Density } from '../../tokens/density';
import { isInputMethodKey } from '../../utils/input-method';
import { cn } from '../../utils/cn';
import { closeOnLoadError } from '../../utils/close-on-load-error';
import { useDismissWhileLoading } from '../../utils/use-dismiss-while-loading';
import { onDemand, usePreloadOnIntent } from '../../utils/load-on-demand';
import { useAppChanges } from '../../utils/use-app-changes';
import { useFormReset } from '../../utils/use-form-reset';
import { useInvalidChange } from '../../utils/use-invalid-change';
import { useReadAgain } from '../../utils/use-read-again';
import { useReadOnLeave } from '../../utils/use-read-on-leave';
import { useLoaded } from '../../utils/use-loaded';
import { withHint } from '../../utils/with-hint';
import {
  ariaFlag,
  pickDescriptionAria,
  splitRootProps,
  type WrapperRootDOMProps,
} from '../../utils/root-props';
import { ScheduleIcon } from '../date-picker/picker-icons';
import { PickerDialogContext } from '../date-picker/picker-dialog-context';
import { COMPACT_WINDOW, useMediaQuery } from '../date-picker/use-media-query';
import type { PickerDialogLabels } from '../date-picker/PickerDialog';
import { IconButton } from '../icon-button/IconButton';
import { TextField, type TextFieldClassNames } from '../text-field/TextField';
import { localeHourCycle } from './hour-cycle';
import { formatTime, parseTimeText } from './time-format';
import type { TimeFieldDialogProps } from './TimeFieldDialog';
import type { TimeFieldListProps } from './TimeFieldList';
import type { TimePickerLabels } from './TimePicker';

/** Words of a {@link TimeField} and its picker, for localisation. */
export interface TimeFieldLabels extends TimePickerLabels, PickerDialogLabels {
  /** The field's placeholder. @default the clock's format, "HH:MM" or "H:MM AM" */
  timeFormatHint: string;
  /**
   * Error when the text isn't a time; `{hint}` is replaced by the format, in your words too.
   * @default "Enter a time such as {hint}"
   */
  invalidTime: string;
  /** Error for a time before `min` or after `max`. @default "Time out of range" */
  timeOutOfRange: string;
  /** The clock icon button. @default "Open time picker" */
  openPicker: string;
  /** The picker's title and name. @default "Select time" */
  title: string;
  /** The picker's dismissing action. @default "Cancel" */
  cancel: string;
  /** The picker's confirming action. @default "OK" */
  ok: string;
}

/**
 * Why a {@link TimeField} refuses its text: `format` (not a time) or `outOfRange` (before `min` or
 * after `max`).
 */
export type TimeInvalidReason = 'format' | 'outOfRange';

/** Classes for each part of a {@link TimeField}. */
export interface TimeFieldClassNames extends Omit<
  TextFieldClassNames,
  'leadingIcon' | 'prefix' | 'suffix' | 'counter'
> {
  /** The text field's root; `className` goes here too. */
  root?: string;
  /** The clock icon button. */
  button?: string;
  /** The docked list of times: its surface. */
  list?: string;
  /** Each time of the docked list. */
  option?: string;
  /** The picker dialog's surface. */
  picker?: string;
}

export interface TimeFieldProps extends WrapperRootDOMProps {
  /** The field's label, e.g. "Opens at". */
  label: ReactNode;
  /** The time (controlled); `null` for none. */
  value?: Time | null;
  /**
   * Initial time when uncontrolled, and the one a reset of its form goes back to (React resets a
   * form once its action is done). Changed after a reset, it's shown too until the next edit, as
   * an `<input>`'s. @default null
   */
  defaultValue?: Time | null;
  /**
   * A time was typed and committed, or picked and confirmed; `null` when cleared, and when the
   * typed text is refused (not a time, before `min`, after `max`): the field then shows its
   * error and holds no time. Answer in the same update: a `null` set later is taken for the app's
   * own and empties the field. The reset of a form it's in calls it too when the field keeps its
   * own time, with `defaultValue`; a controlled `value` stays through a reset, as a controlled
   * input's does, so an app that empties its form sets it.
   *
   * After a refusal the value is already `null`, so setting `null` changes nothing: to clear the
   * refused text from the app, give the field a new `key`.
   */
  onChange?: (value: Time | null) => void;
  /**
   * The text was refused, or is valid again: `true` with the reason (`format` or `outOfRange`)
   * when leaving the field or Enter commits text it refuses, or the picker gives a time out of
   * range, and `false` with `null` when a commit, a picked time, a new value, the form's reset or
   * a new `min` or `max` leaves it valid: a time these let after all is given to `onChange` then. A
   * refused field that leaves the page (a new `key` too) or is hidden by an `Activity` calls `false` as well, so a Save never waits for a field that isn't there.
   * `onChange(null)` can't tell a refused time from a cleared field, and isn't called when the
   * field held no time; this is, so an optional time can still hold a form back.
   * A Save of your own takes the focus before it reads the answer: a typed text is read as the
   * focus leaves the field, which a screen reader's click doesn't make it do.
   * A field made `disabled` or `readOnly` calls `false`, and `true` again once it can be edited, if
   * it's still refused.
   */
  onInvalidChange?: (invalid: boolean, reason: TimeInvalidReason | null) => void;
  /** Earliest time allowed. */
  min?: Time;
  /** Latest time allowed. */
  max?: Time;
  /** 12- or 24-hour clock, for the field and the picker. Left out, the locale's. @default the locale's */
  hourCycle?: 12 | 24;
  /** The field's style. @default "outlined" */
  variant?: 'outlined' | 'filled';
  /**
   * Where the picker opens. `dialog` is the M3 time picker in a dialog. `docked` is a list of
   * times under the field (every `step` minutes, within `min` and `max`) on windows 600px wide
   * or more, for forms with many times; narrower windows still get the dialog. Not in the M3
   * spec, which has no docked time picker.
   * @default "dialog"
   */
  presentation?: 'dialog' | 'docked';
  /**
   * Minutes between the times a docked list offers, counted from midnight; 5 at least. It
   * only shapes the list: any time can still be typed.
   * @default 30
   */
  step?: number;
  /** Whether the picker is open (controlled). */
  open?: boolean;
  /** Whether the picker starts open when uncontrolled. @default false */
  defaultOpen?: boolean;
  /** Called when the picker opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /**
   * Back closes the open picker, as Escape does: the dialog on Back (the browser's Back button,
   * Android's back gesture, the iPhone's edge swipe), and the docked list on Android's back
   * gesture (through a CloseWatcher, where the browser has one). `false` leaves Back to the
   * page. The docked list adds no history entry, so the browser's Back button goes back either
   * way.
   * @default true
   */
  closeOnBack?: boolean;
  /** Helper text below the field. */
  supportingText?: ReactNode;
  /** Marks the field invalid, with `errorMessage` below it. */
  invalid?: boolean;
  /** Error text shown below the field while it's invalid, in place of `supportingText`. */
  errorMessage?: ReactNode;
  /** The field must have a time. @default false */
  required?: boolean;
  /** The field and its clock button can't be used. @default false */
  disabled?: boolean;
  /** The time can be read and focused but not changed. @default false */
  readOnly?: boolean;
  /** More description for the `<input>`, after the supporting or error text. */
  'aria-describedby'?: string;
  /** The id of an element with more details about the `<input>`. */
  'aria-details'?: string;
  /** Read as `invalid` when that's left out, for a form library that sets the attribute. */
  'aria-invalid'?: AriaAttributes['aria-invalid'];
  /** Read as `required` when that's left out, for a form library that sets the attribute. */
  'aria-required'?: AriaAttributes['aria-required'];
  /** Read as `readOnly` when that's left out, for a form library that sets the attribute. */
  'aria-readonly'?: AriaAttributes['aria-readonly'];
  /** Form field name; the input submits the time as shown. */
  name?: string;
  /** The `<input>`'s id, for a `<label for>` or an error summary's link. */
  id?: string;
  /** Icon of the button that opens the picker. */
  clockIcon?: ReactElement;
  /**
   * Web density of the field, `0` to `-3`: each step takes 4px off it (56px at 0, 48px at -2).
   * The picker keeps its size. Left out, the field takes the nearest theme's.
   * @default 0
   */
  density?: Density;
  /**
   * Words the field and its picker show and announce, with English defaults.
   * A {@link LabelsProvider} sets them for the whole app.
   */
  labels?: Partial<TimeFieldLabels>;
  /** The text field's root. */
  ref?: Ref<HTMLDivElement>;
  /** The `<input>`. */
  inputRef?: Ref<HTMLInputElement>;
  /** Classes for the root element, merged with `classNames.root`; consumer classes win. */
  className?: string;
  /** Inline styles for the root element. */
  style?: CSSProperties;
  /** Classes for each part, by slot. */
  classNames?: TimeFieldClassNames;
  /** `data-*` attributes go to the root. */
  [data: `data-${string}`]: string | number | boolean | undefined;
}

const pickerDialog = onDemand<TimeFieldDialogProps>(() =>
  import('./TimeFieldDialog').then((module) => module.TimeFieldDialog),
);

const dockedList = onDemand<TimeFieldListProps>(() =>
  import('./TimeFieldList').then((module) => module.TimeFieldList),
);

const DEFAULT_LABELS: Omit<TimeFieldLabels, 'timeFormatHint' | 'invalidTime'> = {
  timeOutOfRange: 'Time out of range',
  openPicker: 'Open time picker',
  title: 'Select time',
  cancel: 'Cancel',
  ok: 'OK',
  close: 'Close',
  save: 'Save',
  hour: 'Hour',
  minute: 'Minute',
  am: 'AM',
  pm: 'PM',
  period: 'AM or PM',
  dial: 'Clock',
  inputMode: 'Toggle input picker',
  dialMode: 'Toggle dial picker',
  dialValue: (value, total, unit) => `${value} ${unit} of ${total}`,
};

/**
 * A time in a form, for pages that hold many of them, such as a weekly schedule. One compact
 * field with no input mask that reads what people type or paste (`9`, `930`, `9:30`, `9h30`,
 * `21:30`, `9pm`) and shows it in the active format once they leave it; a clock button opens
 * the {@link TimePicker} in a dialog, typed first, or with `presentation="docked"` a list of
 * times under the field. The time sibling of `DateField`.
 *
 * @example
 * <TimeField label="Opens at" value={time} onChange={setTime} />
 */
export function TimeField(props: TimeFieldProps) {
  return (
    <DomDirectionLocale>
      {(directionRef) => <TimeFieldInner {...props} directionRef={directionRef} />}
    </DomDirectionLocale>
  );
}

function TimeFieldInner({
  label,
  value: valueProp,
  defaultValue,
  onChange,
  onInvalidChange,
  min,
  max,
  hourCycle: hourCycleProp,
  variant = 'outlined',
  presentation = 'dialog',
  step = 30,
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
  clockIcon,
  density,
  labels: labelsProp,
  ref,
  inputRef,
  className,
  style,
  classNames,
  directionRef,
  ...rest
}: TimeFieldProps & { directionRef: (element: HTMLElement | null) => void }) {
  const { root, rest: aria } = splitRootProps(rest, { wrapper: true });
  const invalid = invalidProp ?? ariaFlag(ariaInvalid);
  const required = requiredProp ?? ariaFlag(ariaRequired);
  const readOnly = readOnlyProp ?? ariaFlag(ariaReadonly);
  // The page's, as the date field's: React Aria's, in a region laid out the other way, is the
  // locale in another script, which writes `fr-CA`'s 15 h 05 as plain `fr`'s 15:05.
  const locale = usePageLocale();
  const hourCycle = hourCycleProp ?? localeHourCycle(locale);
  const words = useLabels(['TimePicker', 'PickerDialog', 'TimeField'], DEFAULT_LABELS, labelsProp);
  const hint = words.timeFormatHint ?? (hourCycle === 24 ? 'HH:MM' : 'H:MM AM');
  const labels: TimeFieldLabels = {
    ...words,
    timeFormatHint: hint,
    invalidTime: withHint(words.invalidTime ?? 'Enter a time such as {hint}', hint),
  };

  const [value, setControlledValue] = useControlledState(valueProp, defaultValue ?? null, onChange);
  const [appChanges, give] = useAppChanges(value?.toString() ?? '');
  const setValue = (time: Time | null) => {
    give(time?.toString() ?? '');
    setControlledValue(time);
  };
  const show = (time: Time | null) => (time ? formatTime(time, locale, hourCycle) : '');
  const [text, setText] = useState(() => show(value));
  const [error, setError] = useState<string | null>(null);
  // Why the last commit refused the text, until a commit, the picker or a reset leaves it valid.
  // The error under the field goes as soon as the person types again; this stays, since the text
  // is still not a time the app can use.
  const [refusal, setRefusal] = useState<TimeInvalidReason | null>(null);
  // A field nobody can edit has nothing to put right, as `DateInput`.
  const isEditable = !disabled && !readOnly;
  const [isUnread, setUnread] = useState(false);
  const typedRef = useRef(false);
  const isRead = isEditable && !isUnread;
  const shownError = isRead ? error : null;
  useInvalidChange(isRead ? refusal : null, onInvalidChange);
  // A new value or clock from outside replaces what is typed.
  const key = `${value?.toString() ?? ''}|${hourCycle}|${locale}`;
  const [shown, setShown] = useState(key);
  // The key the value takes when the field refuses what is typed and tells the app `null`: that
  // change is the field's own, so the text and its error stay for the person to correct.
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
    // answer. A value that didn't move is an app keeping its time: the mark goes, and a later
    // `null` (a form's reset) is the app's own and empties the field.
    setRefusedKey(null);
  }
  // The field shows an error for the text, so it holds no time: the app is told, as when the
  // text is cleared, and a form never sends the earlier one.
  const refuse = (reason: TimeInvalidReason) => {
    setError(reason === 'format' ? labels.invalidTime : labels.timeOutOfRange);
    setRefusal(reason);
    if (value) {
      setRefusedKey(`|${hourCycle}|${locale}`);
      setValue(null);
    }
  };

  const overlay = useOverlayTriggerState({
    ...(open !== undefined && { isOpen: open }),
    ...(defaultOpen !== undefined && { defaultOpen }),
    ...(onOpenChange && { onOpenChange }),
  });
  const fieldRef = useRootRef(ref, directionRef);
  const domInputRef = useObjectRef(inputRef);
  // The text a refusal kept goes too, though the value it left (`null`) may not move: the text is
  // written again from the value there is then. A controlled value is the app's, and stays.
  const resetRef = useRef(false);
  const { resetting, edited } = useFormReset(
    domInputRef,
    () => {
      resetRef.current = true;
      const isDefault = value?.toString() === defaultValue?.toString();
      if (valueProp === undefined && !isDefault) setControlledValue(defaultValue ?? null);
      setShown('');
    },
    value,
    defaultValue,
  );
  // A docked list needs room under the field; a compact window gets the dialog, full screen.
  const compact = useMediaQuery(COMPACT_WINDOW);
  const docked = presentation === 'docked' && !compact;
  const listId = useId();
  usePreloadOnIntent(fieldRef, docked ? dockedList.preload : pickerDialog.preload, true);
  const [opened, setOpened] = useState(overlay.isOpen);
  if (overlay.isOpen && !opened) setOpened(true);
  // A failed load closes the picker, rather than leaving it open over nothing; its next open
  // tries again.
  const reportLoadError = closeOnLoadError('TimeField', overlay.close);
  const dialogIn =
    useLoaded(pickerDialog, overlay.isOpen && !docked, reportLoadError) !== undefined;
  const listIn = useLoaded(dockedList, overlay.isOpen && docked, reportLoadError) !== undefined;
  // Open with nothing in the page yet: Escape, a press outside the field and focus leaving it
  // close the picker, so its code coming in opens nothing, and the button names no list.
  const waiting = overlay.isOpen && !(docked ? listIn : dialogIn);
  // Typing in the text box moves on too, under the modal dialog (the docked list follows it).
  useDismissWhileLoading(fieldRef, waiting, overlay.close, { closeOnInput: !docked });

  const outOfRange = (time: Time) =>
    (min !== undefined && time.compare(min) < 0) || (max !== undefined && time.compare(max) > 0);

  const accept = (time: Time): boolean => {
    if (outOfRange(time)) {
      setText(show(time));
      refuse('outOfRange');
      return false;
    }
    setError(null);
    setRefusal(null);
    setText(show(time));
    if (time.toString() !== value?.toString()) setValue(time);
    return true;
  };

  const pick = (time: Time) => {
    edited();
    typedRef.current = false;
    accept(time);
  };

  /** Reads the text; `false` when the field refuses it. */
  const commit = (): boolean => {
    if (!isEditable) return true;
    typedRef.current = false;
    if (text.trim() === '') {
      setError(null);
      setRefusal(null);
      if (value) setValue(null);
      return true;
    }
    // Unchanged text needs no reading: it is already this value's format.
    if (value && text === show(value)) {
      setError(null);
      setRefusal(null);
      return true;
    }
    const time = parseTimeText(text, locale);
    if (!time) {
      refuse('format');
      return false;
    }
    return accept(time);
  };

  useReadAgain(
    // The error goes as the person types on.
    shownError !== null && refusal === 'outOfRange',
    () => {
      const time = parseTimeText(text, locale);
      if (time && !outOfRange(time)) accept(time);
    },
    resetting,
    resetRef,
  );
  // A dialog's own Save asks the field first, as `DateInput`: a text it refuses would save no time.
  const dialog = useContext(PickerDialogContext);
  const { commitRef, onLeave } = useReadOnLeave(
    domInputRef,
    commit,
    { isEditable, isUnread, setUnread, typedRef },
    resetting,
  );
  useEffect(
    () =>
      dialog?.addCheck(() => {
        if (domInputRef.current?.matches(':disabled') || commitRef.current()) return true;
        domInputRef.current?.focus();
        return false;
      }),
    [dialog, domInputRef, commitRef],
  );

  const {
    root: rootClassName,
    button,
    picker,
    list,
    option,
    ...fieldClassNames
  } = classNames ?? {};
  return (
    <>
      <TextField
        {...root}
        {...pickDescriptionAria(aria)}
        {...(describedBy !== undefined && { 'aria-describedby': describedBy })}
        {...(details !== undefined && { 'aria-details': details })}
        {...(id !== undefined && { id })}
        ref={fieldRef}
        style={style}
        inputRef={domInputRef}
        variant={variant}
        {...(density !== undefined && { density })}
        label={label}
        value={text}
        onChange={(next: string) => {
          if (resetting.current) return;
          typedRef.current = true;
          setText(next);
          if (error) setError(null);
        }}
        onBlur={onLeave}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || isInputMethodKey(event)) {
            event.continuePropagation();
            return;
          }
          commit();
        }}
        placeholder={hint}
        supportingText={supportingText}
        invalid={invalid || shownError !== null}
        errorMessage={shownError ?? errorMessage}
        // A 24-hour time needs only digits and a separator; "pm" needs letters.
        inputMode={hourCycle === 24 ? 'decimal' : 'text'}
        autoComplete="off"
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        name={name}
        className={cn('w-[9.25rem] max-w-full', rootClassName, className)}
        classNames={fieldClassNames}
        trailingIcon={
          <IconButton
            variant="standard"
            icon={clockIcon ?? <ScheduleIcon />}
            aria-label={labels.openPicker}
            aria-haspopup={docked ? 'listbox' : 'dialog'}
            aria-expanded={overlay.isOpen}
            {...(docked && overlay.isOpen && !waiting && { 'aria-controls': listId })}
            disabled={disabled || readOnly}
            className={button}
            onPress={(event) => {
              // Focus returns to where it was when the picker opened: the text box, except
              // after a touch, where focusing it would raise the on-screen keyboard.
              if (event.pointerType !== 'touch') {
                domInputRef.current?.focus({ preventScroll: true });
              }
              overlay.open();
            }}
          />
        }
      />
      {!opened ? null : docked ? (
        <dockedList.Component
          state={overlay}
          triggerRef={fieldRef}
          id={listId}
          value={value}
          onCommit={pick}
          min={min}
          max={max}
          step={step}
          hourCycle={hourCycle}
          label={labels.title}
          density={density}
          closeOnBack={closeOnBack}
          classNames={{ list, option }}
        />
      ) : (
        <pickerDialog.Component
          open={overlay.isOpen}
          onOpenChange={overlay.setOpen}
          value={value}
          appChanges={appChanges}
          onCommit={pick}
          closeOnBack={closeOnBack}
          hourCycle={hourCycle}
          labels={labels}
          className={picker}
        />
      )}
    </>
  );
}
