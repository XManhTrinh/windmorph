'use client';

import { Time } from '@internationalized/date';
import { animate, useReducedMotion, type AnimationPlaybackControls } from 'motion/react';
import {
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type Ref,
  type RefObject,
} from 'react';
import { mergeProps, useFocusRing, useFocusVisible, useHover } from 'react-aria';
import { useControlledState } from 'react-stately/useControlledState';
import { NO_DEFAULT_LABELS, useLabels } from '../labels/use-labels';
import { useM3Spring } from '../../motion/use-m3-spring';
import { useDomDirection } from '../../primitives/use-dom-direction';
import { useM3Interaction } from '../../primitives/use-m3-interaction';
import { usePageNumberFormatter } from '../../primitives/use-page-number-formatter';
import { usePageLocale } from '../../primitives/use-page-locale';
import { useRootRef } from '../../primitives/use-root-ref';
import { densityAttribute, type Density } from '../../tokens/density';
import { isInputMethodKey } from '../../utils/input-method';
import { hasModifier } from '../../utils/has-modifier';
import { cn } from '../../utils/cn';
import { toLatinDigits } from '../../utils/latin-digits';
import { mergeDataTokens } from '../../utils/merge-data-tokens';
import {
  splitRootProps,
  type DescriptionAria,
  type RootDOMProps,
  type WrapperRootDOMProps,
} from '../../utils/root-props';
import { useInvalidChange } from '../../utils/use-invalid-change';
import { PickerDialogContext } from '../date-picker/picker-dialog-context';
import { KeyboardIcon, ScheduleIcon } from '../date-picker/picker-icons';
import { useMediaQuery } from '../date-picker/use-media-query';
import { IconButton } from '../icon-button/IconButton';
import { localeHourCycle } from './hour-cycle';
import type { TimeInvalidReason } from './TimeField';
import { timePickerStyles } from './time-picker-styles';

/** Compose's clock geometry (TimePicker.kt), in px on the 256px dial. */
const DIAL = 256;
const CENTER = DIAL / 2;
const OUTER_RADIUS = 101;
const INNER_RADIUS = 69;
const HANDLE = 48;
/** A press nearer the centre than this picks the inner 24-hour ring (Compose's `MaxDistance`). */
const INNER_RING_MAX_DISTANCE = 74;
/** Each number on the dial is a 48px target (M3: "Targets for dial selectors should be 48x48dp"). */
const TARGET = 48;

export interface TimePickerLabels {
  /** Name of the hour selector and field. @default "Hour" */
  hour: string;
  /** Name of the minute selector and field. @default "Minute" */
  minute: string;
  /** The AM option. @default "AM" */
  am: string;
  /** The PM option. @default "PM" */
  pm: string;
  /** Name of the AM / PM selector. @default "AM or PM" */
  period: string;
  /** Name of the dial. @default "Clock" */
  dial: string;
  /** {@link TimePickerModeToggle}'s name in dial mode. @default "Toggle input picker" */
  inputMode: string;
  /** {@link TimePickerModeToggle}'s name in input mode. @default "Toggle dial picker" */
  dialMode: string;
  /**
   * Name of a number on the dial (M3: "{Value} Hours or minutes of {Total}"), e.g.
   * "7 hours of 12" or "35 minutes of 60". `value` is the number as the dial shows it
   * ("05"), so the name holds the visible text (WCAG 2.5.3).
   * @default `${value} ${unit} of ${total}`
   */
  dialValue: (value: string, total: number, unit: 'hours' | 'minutes') => string;
}

export interface TimePickerClassNames {
  /** The picker's root; `className` is merged here too. */
  root?: string;
  /** The hour and minute: selectors in dial mode, text fields in input mode. */
  field?: string;
  /** The labels under the input mode's fields ("Hour", "Minute"). */
  fieldLabel?: string;
  /** The colon between the hour and the minute. */
  separator?: string;
  /** The AM / PM selector. */
  period?: string;
  /** Each of the AM / PM selector's options. */
  periodOption?: string;
  /** The clock dial (dial mode): its face, numbers and hand are drawn inside it. */
  dial?: string;
}

export type TimePickerMode = 'dial' | 'input';

// No `aria-description` and the like: the picker's root is a plain container, and no single
// element in it stands for the whole picker.
export interface TimePickerProps extends Omit<WrapperRootDOMProps, DescriptionAria> {
  /** Controlled time (`@internationalized/date` `Time`). */
  value?: Time;
  /** Initial time when uncontrolled. @default 12:00 */
  defaultValue?: Time;
  /** Called with the new time when the user changes it. */
  onChange?: (value: Time) => void;
  /**
   * The typed hour or minute can't be used, or is right again: `true` with the reason as a number
   * that isn't one shows (25, or an emptied field: `format`, never `outOfRange`, since the picker
   * has no limits), and `false` with `null` once it's corrected, or gives way to the time there is
   * (the person moves on in the picker, the mode or clock changes, a new `value`), or the picker
   * leaves the page or is hidden by an `Activity`. As `onChange`, it's called as they type.
   * `onChange` only gives times, so this is what holds back an OK or a Save of your own.
   * Such a Save needn't take the focus first, as one beside a typed date does: both have been
   * called by then.
   */
  onInvalidChange?: (invalid: boolean, reason: TimeInvalidReason | null) => void;
  /** 12- or 24-hour clock. Left out, the locale's hour cycle (12 in en-US, 24 in en-GB). */
  hourCycle?: 12 | 24;
  /** The clock dial, or typed hour and minute fields (controlled). */
  mode?: TimePickerMode;
  /** Initial mode when uncontrolled. @default "dial" */
  defaultMode?: TimePickerMode;
  /** Called when the user switches between the dial and the typed input. */
  onModeChange?: (mode: TimePickerMode) => void;
  /**
   * `vertical` stacks the time over the dial; `horizontal` (landscape) puts them side by
   * side. `auto` picks vertical when the window is tall enough, horizontal when it is only
   * wide enough, and the typed input when neither fits, so the picker never scrolls (M3
   * time picker placement and adaptive design). @default "auto"
   */
  layout?: 'vertical' | 'horizontal' | 'auto';
  /**
   * Words the picker shows and announces, with English defaults. A {@link LabelsProvider} sets them
   * for the whole app.
   */
  labels?: Partial<TimePickerLabels>;
  /**
   * Web density of the input mode, `0` to `-3`: each step takes 4px off the typed hour and
   * minute fields (72px at 0, 60px at -3). The dial keeps its size: M3 doesn't make time
   * pickers denser, since its 48px number targets are part of their accessibility. Left out,
   * the picker takes the density of the nearest `ThemeProvider` or `ThemeScope`.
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
  classNames?: TimePickerClassNames;
  /** `data-*` attributes go to the root. */
  [data: `data-${string}`]: string | number | boolean | undefined;
}

/*
 * Window sizes for `layout="auto"`, from the picker in a `PickerDialog` (24px around the
 * panel, 24px padding, the title and the actions): the vertical dial needs 568px of
 * height; the horizontal one 452px of height and 640px of width.
 */
const SHORT_WINDOW = '(max-height: 567.98px)';
const NO_ROOM_FOR_DIAL = '(max-height: 451.98px), (max-height: 567.98px) and (max-width: 639.98px)';

/** Where an `auto` time picker's dial fits: `vertical`, `horizontal` or `none`. */
export function useTimePickerRoom(): 'vertical' | 'horizontal' | 'none' {
  const short = useMediaQuery(SHORT_WINDOW);
  const noRoom = useMediaQuery(NO_ROOM_FOR_DIAL);
  return noRoom ? 'none' : short ? 'horizontal' : 'vertical';
}

type TimeUnit = 'hour' | 'minute';

interface TypedNumber {
  field: TimeUnit;
  text: string;
  /** The time last given to the app from this field, which it may answer with later. */
  given: Time | undefined;
}

const numberOf = (text: string) => Number(toLatinDigits(text));

/** Whether a typed text is a number in the range: not an empty one, nor a digit nothing reads. */
const isUsable = (text: string, { min, max }: { min: number; max: number }) =>
  text !== '' && numberOf(text) >= min && numberOf(text) <= max;

const defaultDialValue = (value: string, total: number, unit: 'hours' | 'minutes') =>
  `${value} ${unit} of ${total}`;

/**
 * M3 time picker (Compose's `TimePicker` and `TimeInput`): hour and minute selectors you
 * can type in, with an AM / PM selector, and a clock dial whose numbers are buttons (press,
 * drag, or Tab to one and press Enter; the hour moves on to the minutes); or typed fields
 * in input mode. It turns to a horizontal layout, or the input mode, when the window has
 * no room for the dial. Put it in a {@link PickerDialog} for the modal form, with a
 * {@link TimePickerModeToggle}.
 *
 * A typed number that isn't an hour or a minute (25) stays, marked invalid, until it's corrected or
 * the person moves on in the picker. The dialog's full-screen Save and a
 * {@link PickerDialogConfirmButton} wait for a time; `onInvalidChange` holds a button of your own.
 *
 * @example
 * <TimePicker value={time} onChange={setTime} />
 */
export function TimePicker({
  value,
  defaultValue,
  onChange,
  onInvalidChange,
  hourCycle: hourCycleProp,
  mode: modeProp,
  defaultMode = 'dial',
  onModeChange,
  layout = 'auto',
  labels: labelsProp,
  density,
  id,
  ref,
  className,
  style,
  classNames,
  ...rest
}: TimePickerProps) {
  const labels = useLabels('TimePicker', NO_DEFAULT_LABELS, labelsProp);
  const { root: data } = splitRootProps(rest, { wrapper: true });
  const locale = usePageLocale();
  const hourCycle = hourCycleProp ?? localeHourCycle(locale);
  const [time, setValue] = useControlledState(value, defaultValue ?? new Time(12, 0), onChange);
  // What is typed in a field, over the time's own number. One that can't be used stays as the focus
  // leaves the picker, for the person to correct: pressing the app's OK is what left it, and the
  // time there was isn't theirs. It gives way once they do anything else in the picker, that time
  // in sight, and to a new time from the app: any change after the one its typing made, but for the
  // app's late answer to it, or to a number typed on the way ("2", then "25").
  const [typed, setTyped] = useState<TypedNumber | null>(null);
  const setTime = (next: Time) => {
    setTyped(null);
    setValue(next);
  };
  const [chosenMode] = useControlledState(modeProp, defaultMode, onModeChange);
  const room = useTimePickerRoom();
  const fits = layout === 'auto' ? room : layout;
  const mode = fits === 'none' ? 'input' : chosenMode;
  const resolvedLayout = mode === 'input' || fits === 'none' ? 'vertical' : fits;
  const [selection, setSelection] = useState<'hour' | 'minute'>('hour');
  const styles = timePickerStyles({ hourCycle, mode, layout: resolvedLayout });
  const ranges = {
    hour: hourCycle === 24 ? { min: 0, max: 23 } : { min: 1, max: 12 },
    minute: { min: 0, max: 59 },
  };
  // Another face or clock starts from the time there is.
  const face = `${mode}|${hourCycle}`;
  const [shownFace, setShownFace] = useState(face);
  if (face !== shownFace) {
    setShownFace(face);
    setTyped(null);
  }
  const [seen, setSeen] = useState({ typed, time });
  if (typed !== seen.typed || time.compare(seen.time) !== 0) {
    setSeen({ typed, time });
    if (typed && typed === seen.typed && typed.given?.compare(time) !== 0) setTyped(null);
  }
  const refused = typed && !isUsable(typed.text, ranges[typed.field]) ? typed.field : null;
  useInvalidChange(refused === null ? null : 'format', onInvalidChange);
  const hourRef = useRef<HTMLInputElement>(null);
  const minuteRef = useRef<HTMLInputElement>(null);
  const refusedRef = useRef(refused);
  useLayoutEffect(() => {
    refusedRef.current = refused;
  });
  // A dialog's own Save asks: it stays open on a number that can't be used, with the focus there.
  const dialog = useContext(PickerDialogContext);
  useEffect(
    () =>
      dialog?.addCheck(() => {
        if (refusedRef.current === null) return true;
        const box = (refusedRef.current === 'hour' ? hourRef : minuteRef).current;
        // In a disabled `<fieldset>`: nobody can put it right.
        if (box?.matches(':disabled')) return true;
        box?.focus();
        return false;
      }),
    [dialog],
  );
  const pad = usePageNumberFormatter({ minimumIntegerDigits: 2, useGrouping: false });
  const plain = usePageNumberFormatter({ useGrouping: false });
  const isPm = time.hour >= 12;
  const displayHour = hourCycle === 24 ? time.hour : time.hour % 12 || 12;
  // Two digits on both clocks, as Compose's selector and input show a 12-hour "02"
  // (`hourForDisplay.toLocalString(minDigits = 2)`). On the dial only the 12-hour hours stay
  // unpadded; its minutes and 24-hour hours are two digits, and each is named as shown.
  const formatHour = (n: number) => pad.format(n);
  const setPeriod = (pm: boolean) => {
    if (pm === isPm) setTyped(null);
    else setTime(time.set({ hour: (time.hour + 12) % 24 }));
  };
  const timeWith = (field: TimeUnit, n: number) =>
    field === 'minute'
      ? time.set({ minute: n })
      : time.set({ hour: hourCycle === 24 ? n : (n % 12) + (isPm ? 12 : 0) });
  const typing = (field: TimeUnit) => ({
    ...ranges[field],
    draft: typed?.field === field ? typed.text : null,
    onCommit: (n: number) => setTime(timeWith(field, n)),
    onType: (text: string) => {
      const given = isUsable(text, ranges[field]) ? timeWith(field, numberOf(text)) : typed?.given;
      setTyped({ field, text, given });
    },
    onFocus: () => {
      setTyped((current) => (current?.field === field ? current : null));
      setSelection(field);
    },
    onLeave: (isInPicker: boolean) =>
      setTyped((current) =>
        isInPicker || !current || isUsable(current.text, ranges[current.field]) ? null : current,
      ),
  });
  const hourLabel = labels.hour ?? 'Hour';
  const minuteLabel = labels.minute ?? 'Minute';
  // The page's direction where the picker sits (its `dir`, not only the locale's), which the
  // AM / PM options follow inside the time's left-to-right row (2026-10-17).
  const [direction, directionRef] = useDomDirection();
  const rootRef = useRootRef(ref, directionRef);

  return (
    <div
      {...data}
      id={id}
      ref={rootRef}
      style={style}
      // The time picker's component tokens (time-picker-tokens.ts).
      data-tokens={mergeDataTokens('md-comp-time-picker', data)}
      data-mode={mode}
      data-layout={resolvedLayout}
      {...densityAttribute(density)}
      className={styles.root({ class: cn(classNames?.root, className) })}
    >
      {/* Time reads hour : minute, then AM / PM, in every direction (Compose forces LTR). */}
      <div dir="ltr" className={styles.display()}>
        <div className={styles.time()}>
          <NumberField
            label={hourLabel}
            value={displayHour}
            {...typing('hour')}
            inputRef={hourRef}
            format={formatHour}
            // Input mode moves on to the minute once the hour is complete (Compose's TimeInput).
            onComplete={mode === 'input' ? () => minuteRef.current?.focus() : undefined}
            selector={mode === 'dial'}
            selected={selection === 'hour'}
            styles={styles}
            classNames={classNames}
          />
          <span aria-hidden="true" className={styles.separator({ class: classNames?.separator })}>
            :
          </span>
          <NumberField
            label={minuteLabel}
            value={time.minute}
            {...typing('minute')}
            format={(n) => pad.format(n)}
            inputRef={minuteRef}
            selector={mode === 'dial'}
            selected={selection === 'minute'}
            styles={styles}
            classNames={classNames}
          />
        </div>
        {hourCycle === 12 && (
          <PeriodGroup
            label={labels.period ?? 'AM or PM'}
            am={labels.am ?? 'AM'}
            pm={labels.pm ?? 'PM'}
            isPm={isPm}
            onChange={setPeriod}
            direction={direction}
            styles={styles}
            classNames={classNames}
          />
        )}
      </div>
      {mode === 'dial' && (
        <Dial
          time={time}
          setTime={setTime}
          selection={selection}
          onHourPicked={() => setSelection('minute')}
          hourCycle={hourCycle}
          label={labels.dial ?? 'Clock'}
          valueLabel={labels.dialValue ?? defaultDialValue}
          format={(n, minutes) => (minutes || hourCycle === 24 ? pad.format(n) : plain.format(n))}
          styles={styles}
          className={classNames?.dial}
        />
      )}
    </div>
  );
}

export interface TimePickerModeToggleProps extends RootDOMProps<HTMLButtonElement> {
  /** The time picker's mode; the toggle switches to the other one. */
  mode: TimePickerMode;
  /** Called with the other mode when the toggle is pressed. */
  onModeChange: (mode: TimePickerMode) => void;
  /**
   * Words the toggle announces (`inputMode`, `dialMode`), with English defaults. Takes the same
   * object as the time picker's `labels`, so one set of words covers both. A {@link LabelsProvider}
   * sets them for the whole app.
   */
  labels?: Partial<TimePickerLabels>;
  /** Shown in dial mode. Defaults to Material Symbols' keyboard. */
  keyboardIcon?: ReactElement;
  /** Shown in input mode. Defaults to Material Symbols' schedule (a clock). */
  clockIcon?: ReactElement;
  /** Classes for the icon button; consumer classes win. */
  className?: string;
  /** Inline styles for the icon button. */
  style?: CSSProperties;
  /** The icon button's id. */
  id?: string;
  /** Ref to the icon button. */
  ref?: Ref<HTMLButtonElement>;
}

/**
 * The time picker's keyboard / clock icon button (M3: "The input selector should be
 * accessible from the dial selector via the keyboard icon"), for `PickerDialog`'s
 * `modeToggleButton`. Hidden when the window has no room for the dial, where an `auto`
 * time picker shows only the input.
 *
 * @example
 * <PickerDialog variant="time" modeToggleButton={<TimePickerModeToggle mode={mode} onModeChange={setMode} />} …>
 *   <TimePicker mode={mode} onModeChange={setMode} />
 * </PickerDialog>
 */
export function TimePickerModeToggle({
  mode,
  onModeChange,
  labels: labelsProp,
  keyboardIcon,
  clockIcon,
  className,
  style,
  id,
  ref,
  ...dom
}: TimePickerModeToggleProps) {
  const labels = useLabels('TimePicker', NO_DEFAULT_LABELS, labelsProp);
  const room = useTimePickerRoom();
  if (room === 'none') return null;
  // The icon button is the toggle's root: it takes the DOM attributes too.
  const own = { ...dom, className, style, id, ref };
  return mode === 'dial' ? (
    <IconButton
      variant="standard"
      // The dialog isn't dense, only the input mode's fields.
      density={0}
      icon={keyboardIcon ?? <KeyboardIcon />}
      aria-label={labels.inputMode ?? 'Toggle input picker'}
      onPress={() => onModeChange('input')}
      {...own}
    />
  ) : (
    <IconButton
      variant="standard"
      density={0}
      icon={clockIcon ?? <ScheduleIcon />}
      aria-label={labels.dialMode ?? 'Toggle dial picker'}
      onPress={() => onModeChange('dial')}
      {...own}
    />
  );
}

/**
 * The AM / PM selector: a radio group (M3: "Radio button (in list)"), so it is one Tab stop
 * on the checked option and the arrow keys move the choice, as WAI-ARIA's radio group.
 */
function PeriodGroup({
  label,
  am,
  pm,
  isPm,
  onChange,
  direction,
  styles,
  classNames,
}: {
  label: string;
  am: string;
  pm: string;
  isPm: boolean;
  onChange: (pm: boolean) => void;
  /** The picker's laid-out direction (the locale's in the server's render). */
  direction: 'ltr' | 'rtl';
  styles: ReturnType<typeof timePickerStyles>;
  classNames: TimePickerClassNames | undefined;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (hasModifier(event)) return;
    const forward = direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const backward = direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    const step =
      event.key === 'ArrowDown' || event.key === forward
        ? 1
        : event.key === 'ArrowUp' || event.key === backward
          ? -1
          : 0;
    if (step === 0) return;
    event.preventDefault();
    // Two options: either step moves to the other one, wrapping.
    const next = !isPm;
    onChange(next);
    refs.current[next ? 1 : 0]?.focus();
  };
  return (
    // The options keep the page's direction for their order in the horizontal layout.
    <div
      role="radiogroup"
      aria-label={label}
      dir={direction}
      onKeyDown={onKeyDown}
      data-slot="period-selector"
      className={styles.period({ class: classNames?.period })}
    >
      {[false, true].map((option) => (
        <PeriodOption
          key={String(option)}
          ref={(element) => {
            refs.current[option ? 1 : 0] = element;
          }}
          label={option ? pm : am}
          selected={isPm === option}
          onSelect={() => onChange(option)}
          className={styles.periodOption({ class: classNames?.periodOption })}
        />
      ))}
    </div>
  );
}

function PeriodOption({
  label,
  selected,
  onSelect,
  className,
  ref: refProp,
}: {
  label: string;
  selected: boolean;
  onSelect: () => void;
  className: string;
  ref: (element: HTMLButtonElement | null) => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const { interactionProps, dataAttributes } = useM3Interaction({}, ref);
  return (
    <button
      {...mergeProps(interactionProps, { onClick: onSelect })}
      {...dataAttributes}
      ref={(element) => {
        ref.current = element;
        refProp(element);
      }}
      type="button"
      role="radio"
      aria-checked={selected}
      tabIndex={selected ? 0 : -1}
      data-slot="period-selector-option"
      data-selected={selected || undefined}
      className={className}
    >
      {label}
    </button>
  );
}

/**
 * A typed hour or minute: the input mode's 96 × 72px field with its label below, or in
 * dial mode the 96 × 80px selector, which picks the dial's face when focused and takes
 * digits too (M3: "The dial time picker supports both manual and dial input").
 */
function NumberField({
  label,
  value,
  min,
  max,
  format,
  onCommit,
  onComplete,
  inputRef,
  selector,
  selected,
  draft,
  onType,
  onFocus,
  onLeave,
  styles,
  classNames,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  format: (n: number) => string;
  onCommit: (value: number) => void;
  /** Called once a typed value can't take another digit (two digits, or "3" for an hour). */
  onComplete?: (() => void) | undefined;
  inputRef?: RefObject<HTMLInputElement | null>;
  selector: boolean;
  selected: boolean;
  /** What is typed, over the `value`; `null` for nothing typed. */
  draft: string | null;
  onType: (text: string) => void;
  onFocus: () => void;
  /** The focus leaves the field, for another part of the picker or not. */
  onLeave: (isInPicker: boolean) => void;
  styles: ReturnType<typeof timePickerStyles>;
  classNames: TimePickerClassNames | undefined;
}) {
  const { focusProps, isFocusVisible } = useFocusRing();
  // A selector shows hover and pressed state layers (M3 states: Enabled, Hover, Focus, Pressed).
  const { hoverProps, isHovered } = useHover({ isDisabled: !selector });
  const [pressed, setPressed] = useState(false);
  const release = () => setPressed(false);
  const invalid = draft !== null && !isUsable(draft, { min, max });
  const input = (
    <input
      {...mergeProps(focusProps, hoverProps, {
        onFocus: (event: { currentTarget: HTMLInputElement }) => {
          event.currentTarget.select();
          onFocus();
        },
      })}
      ref={inputRef}
      onPointerDown={() => selector && setPressed(true)}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      inputMode="numeric"
      aria-label={label}
      aria-invalid={invalid || undefined}
      maxLength={2}
      value={draft ?? format(value)}
      data-slot={selector ? 'time-selector' : undefined}
      data-selected={(selector && selected) || undefined}
      data-focus-visible={(selector && isFocusVisible) || undefined}
      data-hovered={(selector && isHovered) || undefined}
      data-pressed={(selector && pressed) || undefined}
      onChange={(event) => {
        // Digits of any script: the field shows the locale's own.
        const text = event.target.value.replace(/\P{Nd}/gu, '');
        const next = numberOf(text);
        const usable = isUsable(text, { min, max });
        if (usable) onCommit(next);
        // After the commit, which drops what was typed before.
        onType(text);
        if (!usable) return;
        if (text.length === 2 || next * 10 > max) onComplete?.();
      }}
      onBlur={(event) => {
        // The picker's root has `data-layout`.
        const picker = event.currentTarget.closest('[data-layout]');
        onLeave(picker?.contains(event.relatedTarget) === true);
      }}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
        if (hasModifier(event) || isInputMethodKey(event)) return;
        event.preventDefault();
        const step = event.key === 'ArrowUp' ? 1 : -1;
        const next = value + step > max ? min : value + step < min ? max : value + step;
        onCommit(next);
      }}
      className={
        selector
          ? styles.selector({ class: classNames?.field })
          : styles.field({ class: classNames?.field })
      }
    />
  );
  if (selector) return input;
  return (
    <label className={styles.fieldColumn()}>
      {input}
      <span aria-hidden="true" className={styles.fieldLabel({ class: classNames?.fieldLabel })}>
        {label}
      </span>
    </label>
  );
}

/** Angle of a dial position (0 at 12 o'clock, clockwise), in turns. */
const turnOf = (x: number, y: number) =>
  (Math.atan2(x - CENTER, CENTER - y) / (2 * Math.PI) + 1) % 1;
const pointOf = (turn: number, radius: number) => ({
  x: CENTER + radius * Math.sin(turn * 2 * Math.PI),
  y: CENTER - radius * Math.cos(turn * 2 * Math.PI),
});

interface DialNumber {
  value: number;
  turn: number;
  radius: number;
}

/** The numbers on the face: minutes in fives, hours 12 / 1–11, plus 12–23 inside for 24 hours. */
function dialNumbers(minutes: boolean, hourCycle: 12 | 24): DialNumber[] {
  const ring = (radius: number, valueAt: (i: number) => number) =>
    Array.from({ length: 12 }, (_, i) => ({ value: valueAt(i), turn: i / 12, radius }));
  if (minutes) return ring(OUTER_RADIUS, (i) => i * 5);
  if (hourCycle === 12) return ring(OUTER_RADIUS, (i) => i || 12);
  // 24 hours: 00–11 on the outer ring, 12–23 on the inner one (as Compose and Android).
  return [...ring(OUTER_RADIUS, (i) => i), ...ring(INNER_RADIUS, (i) => i + 12)];
}

/** The shortest signed way round the dial from one turn to another, in turns (−½ to ½). */
const shortestTurn = (from: number, to: number) => ((((to - from) % 1) + 1.5) % 1) - 0.5;

/**
 * How close the hand is to its value when it counts as there: Compose's turn ends at the
 * spring's visibility threshold of 0.01 rad (about 0.6°), and here within 1px of the radius
 * too, while the last fraction of the spring still plays out.
 */
const ARRIVED_TURN = 0.01 / (2 * Math.PI);
const ARRIVED_RADIUS = 1;

/** Runs and clears the callbacks waiting in `queue`. */
const flush = (queue: RefObject<(() => void)[]>) => {
  const callbacks = queue.current;
  queue.current = [];
  for (const callback of callbacks) callback();
};

/**
 * The hand's track, handle and the clip of the `on-primary` numbers follow the drawn angle,
 * set as attributes from an animation (no React render per frame). It turns to a new value
 * on the default spatial spring along the shortest arc (M3: "Spatial springs apply to …
 * rotation"; Compose animates the selector on hour ↔ minute and taps), follows a drag
 * directly, and jumps under reduced motion. Returns `whenSettled`, which runs a callback
 * once the hand rests on its value.
 */
function useDialHand(
  turn: number,
  radius: number,
  follow: RefObject<boolean>,
  parts: RefObject<{
    track: SVGLineElement | null;
    handle: SVGCircleElement | null;
    clip: SVGCircleElement | null;
  }>,
) {
  const spring = useM3Spring('spatial', 'default');
  const reducedMotion = useReducedMotion() ?? false;
  const drawn = useRef({ turn, radius });
  const animation = useRef<AnimationPlaybackControls | null>(null);
  // Callbacks waiting for the hand to arrive (`whenSettled`), and whether it has.
  const settled = useRef<(() => void)[]>([]);
  const arrived = useRef(true);

  // Before paint, so the hand never flashes at its new value before turning there.
  useLayoutEffect(() => {
    const draw = (nextTurn: number, nextRadius: number) => {
      drawn.current = { turn: nextTurn, radius: nextRadius };
      const point = pointOf(nextTurn, nextRadius);
      const { track, handle, clip } = parts.current;
      track?.setAttribute('x2', String(point.x));
      track?.setAttribute('y2', String(point.y));
      for (const circle of [handle, clip]) {
        circle?.setAttribute('cx', String(point.x));
        circle?.setAttribute('cy', String(point.y));
      }
    };
    const from = drawn.current;
    const delta = shortestTurn(from.turn, turn);
    animation.current?.stop();
    animation.current = null;
    if (follow.current || reducedMotion || (delta === 0 && from.radius === radius)) {
      draw(turn, radius);
      arrived.current = true;
      flush(settled);
      return;
    }
    // React has written the new value's attributes; start from where the hand was.
    draw(from.turn, from.radius);
    arrived.current = false;
    // Two frames in a row within the threshold: the hand swinging past its value at speed
    // (the expressive spring overshoots by about 1.5%) doesn't count as there.
    let near = false;
    animation.current = animate(0, 1, {
      ...spring,
      onUpdate: (progress) => {
        draw(from.turn + delta * progress, from.radius + (radius - from.radius) * progress);
        const close =
          Math.abs(delta * (1 - progress)) <= ARRIVED_TURN &&
          Math.abs((radius - from.radius) * (1 - progress)) <= ARRIVED_RADIUS;
        if (close && near && !arrived.current) {
          arrived.current = true;
          flush(settled);
        }
        near = close;
      },
      // A spring rests within a small distance of its target; end exactly on the value.
      onComplete: () => {
        draw(turn, radius);
        animation.current = null;
        arrived.current = true;
        flush(settled);
      },
    });
  }, [turn, radius, follow, parts, reducedMotion, spring]);

  useEffect(
    () => () => {
      animation.current?.stop();
      settled.current = [];
    },
    [],
  );

  /** Runs `callback` once the hand has arrived at its value (at once if it already has). */
  return (callback: () => void) => {
    if (animation.current && !arrived.current) settled.current.push(callback);
    else callback();
  };
}

/**
 * Which faces to draw: the current one, and the one it replaced while that fades out
 * (Compose crossfades the hour and minute faces).
 */
function useFaces(minutes: boolean) {
  const [faces, setFaces] = useState<{ current: boolean; leaving: boolean | null }>({
    current: minutes,
    leaving: null,
  });
  if (faces.current !== minutes) setFaces({ current: minutes, leaving: faces.current });
  const clearLeaving = () => setFaces((previous) => ({ ...previous, leaving: null }));
  return { leaving: faces.leaving, clearLeaving };
}

function Dial({
  time,
  setTime,
  selection,
  onHourPicked,
  hourCycle,
  label,
  valueLabel,
  format,
  styles,
  className,
}: {
  time: Time;
  setTime: (time: Time) => void;
  selection: 'hour' | 'minute';
  onHourPicked: () => void;
  hourCycle: 12 | 24;
  label: string;
  valueLabel: (value: string, total: number, unit: 'hours' | 'minutes') => string;
  /** A number as shown on the hour face (`minutes` false) or the minute face. */
  format: (n: number, minutes: boolean) => string;
  styles: ReturnType<typeof timePickerStyles>;
  className?: string | undefined;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const numberRefs = useRef<(SVGGElement | null)[]>([]);
  const hand = useRef<{
    track: SVGLineElement | null;
    handle: SVGCircleElement | null;
    clip: SVGCircleElement | null;
  }>({ track: null, handle: null, clip: null });
  const pressing = useRef(false);
  // True while a press moves across the dial: the hand follows it without a spring.
  const dragging = useRef(false);
  const pendingFocus = useRef<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const { isFocusVisible } = useFocusVisible();
  const clipId = useId();
  const minutes = selection === 'minute';
  const { leaving, clearLeaving } = useFaces(minutes);
  const isPm = time.hour >= 12;
  const numbers = dialNumbers(minutes, hourCycle);

  const selectedTurn = minutes ? time.minute / 60 : (time.hour % 12) / 12;
  const selectedRadius =
    !minutes && hourCycle === 24 && time.hour >= 12 ? INNER_RADIUS : OUTER_RADIUS;
  const handle = pointOf(selectedTurn, selectedRadius);
  const whenSettled = useDialHand(selectedTurn, selectedRadius, dragging, hand);
  // A tapped hour's switch to the minutes, waiting for the hand (cancelled by a new press,
  // a face change or unmounting).
  const switchTimer = useRef<number | undefined>(undefined);
  const cancelSwitch = () => {
    window.clearTimeout(switchTimer.current);
    switchTimer.current = undefined;
  };
  useEffect(() => cancelSwitch, [minutes]);
  const selectedValue = minutes ? time.minute : hourCycle === 24 ? time.hour : time.hour % 12 || 12;
  // The number Tab lands on: the chosen one, or the nearest five for other minutes.
  const tabStop = numbers.findIndex(({ value }) =>
    minutes ? value === (Math.round(time.minute / 5) * 5) % 60 : value === selectedValue,
  );

  // After an hour is chosen with the keyboard, focus follows to the chosen minute.
  useEffect(() => {
    if (pendingFocus.current === null) return;
    numberRefs.current[pendingFocus.current]?.focus();
    pendingFocus.current = null;
  });

  // The replaced face is gone once it has faded out (or at once without transitions).
  useEffect(() => {
    if (leaving === null) return;
    const timeout = window.setTimeout(clearLeaving, 1000);
    return () => window.clearTimeout(timeout);
  }, [leaving, clearLeaving]);

  const toTime = (value: number) =>
    minutes
      ? time.set({ minute: value })
      : time.set({ hour: hourCycle === 24 ? value : (value % 12) + (isPm ? 12 : 0) });

  // The minute face replaces the hour face's numbers, so focus on one of them would drop to
  // the page: it moves on to the chosen minute's number, as for the keyboard.
  const switchToMinutes = () => {
    if (svgRef.current?.contains(document.activeElement)) {
      pendingFocus.current = Math.round(time.minute / 5) % 12;
    }
    onHourPicked();
  };

  const activate = (value: number) => {
    setTime(toTime(value));
    if (!minutes) {
      pendingFocus.current = Math.round(time.minute / 5) % 12;
      onHourPicked();
    }
  };

  const pick = (event: PointerEvent<SVGSVGElement>) => {
    const box = svgRef.current!.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * DIAL;
    const y = ((event.clientY - box.top) / box.height) * DIAL;
    const step = Math.round(turnOf(x, y) * 12) % 12;
    // Taps and drags pick minutes in fives (Compose); the keyboard and typing reach any minute.
    if (minutes) {
      setTime(time.set({ minute: step * 5 }));
      return;
    }
    const innerRing =
      hourCycle === 24 && Math.hypot(x - CENTER, y - CENTER) < INNER_RING_MAX_DISTANCE;
    const hour = hourCycle === 24 ? step + (innerRing ? 12 : 0) : step + (isPm ? 12 : 0);
    setTime(time.set({ hour }));
  };

  const onNumberKeyDown = (event: KeyboardEvent<SVGGElement>, index: number) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      // Once for a key held down: picking an hour moves focus to a minute, where the
      // key's repeat picked that minute too, moving the time to the nearest five.
      if (!event.repeat) activate(numbers[index]!.value);
      return;
    }
    const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[event.key];
    if (step === undefined || hasModifier(event)) return;
    event.preventDefault();
    // Clockwise through the values; a 24-hour face runs on from 11 to 12 on the inner ring.
    const next = (index + step + numbers.length) % numbers.length;
    setFocused(next);
    numberRefs.current[next]?.focus();
  };

  const total = minutes ? 60 : hourCycle;
  const unit = minutes ? 'minutes' : 'hours';
  const endPress = () => {
    pressing.current = false;
    dragging.current = false;
  };
  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${DIAL} ${DIAL}`}
      role="group"
      aria-label={label}
      onPointerDown={(event) => {
        cancelSwitch();
        pressing.current = true;
        event.currentTarget.setPointerCapture?.(event.pointerId);
        pick(event);
      }}
      onPointerMove={(event) => {
        if (!pressing.current) return;
        dragging.current = true;
        pick(event);
      }}
      onPointerUp={() => {
        if (pressing.current && !minutes) {
          if (dragging.current) {
            // A drag already shows the hour under the finger: switch on release.
            switchToMinutes();
          } else {
            // A tap turns the hand to the hour, shows it for 100ms, then switches
            // (Compose's `onTap`: `rotateTo(animate = true)`, `delay(100)`).
            whenSettled(() => {
              switchTimer.current = window.setTimeout(switchToMinutes, 100);
            });
          }
        }
        endPress();
      }}
      onPointerCancel={endPress}
      className={cn(styles.dial(), className)}
    >
      <defs>
        <clipPath id={clipId}>
          <circle
            ref={(element) => {
              hand.current.clip = element;
            }}
            cx={handle.x}
            cy={handle.y}
            r={HANDLE / 2}
          />
        </clipPath>
      </defs>
      <circle
        cx={CENTER}
        cy={CENTER}
        r={CENTER}
        data-slot="clock-dial"
        className={styles.dialFace()}
      />
      <line
        ref={(element) => {
          hand.current.track = element;
        }}
        x1={CENTER}
        y1={CENTER}
        x2={handle.x}
        y2={handle.y}
        strokeWidth={2}
        className={styles.dialTrack()}
      />
      <circle cx={CENTER} cy={CENTER} r={4} className={styles.dialHandle()} />
      <circle
        ref={(element) => {
          hand.current.handle = element;
        }}
        cx={handle.x}
        cy={handle.y}
        r={HANDLE / 2}
        data-slot="clock-dial-selector-handle"
        className={styles.dialHandle()}
      />
      {leaving !== null && (
        <g
          key={`leaving-${String(leaving)}`}
          aria-hidden="true"
          onTransitionEnd={clearLeaving}
          className={styles.dialFaceLeaving()}
        >
          {dialNumbers(leaving, hourCycle).map(({ value, turn, radius }, index) => {
            const point = pointOf(turn, radius);
            return (
              <text
                key={index}
                x={point.x}
                y={point.y}
                textAnchor="middle"
                dominantBaseline="central"
                className={styles.dialNumberText()}
              >
                {format(value, leaving)}
              </text>
            );
          })}
        </g>
      )}
      <g
        key={`face-${String(minutes)}`}
        className={leaving === null ? undefined : styles.dialFaceEntering()}
      >
        {numbers.map(({ value, turn, radius }, index) => {
          const point = pointOf(turn, radius);
          const selected = value === selectedValue && (minutes ? time.minute % 5 === 0 : true);
          return (
            <g
              key={index}
              ref={(element) => {
                numberRefs.current[index] = element;
              }}
              role="button"
              tabIndex={index === (focused ?? tabStop) ? 0 : -1}
              aria-label={valueLabel(format(value, minutes), total, unit)}
              aria-pressed={selected}
              data-selected={selected || undefined}
              onFocus={() => setFocused(index)}
              onBlur={() => setFocused(null)}
              onKeyDown={(event) => onNumberKeyDown(event, index)}
              onClick={(event) => {
                // Assistive technology activates with a click that has no pointer behind it.
                if (event.detail === 0) activate(value);
              }}
              className={styles.dialNumber()}
            >
              <circle cx={point.x} cy={point.y} r={TARGET / 2} className={styles.dialNumberHit()} />
              {focused === index && isFocusVisible && (
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={TARGET / 2 - 1}
                  strokeWidth={3}
                  data-selected={selected || undefined}
                  className={styles.dialFocus()}
                />
              )}
              <text
                x={point.x}
                y={point.y}
                textAnchor="middle"
                dominantBaseline="central"
                aria-hidden="true"
                data-selected={selected || undefined}
                className={styles.dialNumberText()}
              >
                {format(value, minutes)}
              </text>
            </g>
          );
        })}
        {/*
         * The numbers again in `on-primary`, clipped to the handle, so whatever part of a
         * number the handle covers reads on it (M3: the selected label is `on-primary`;
         * Compose blends the two layers the same way).
         */}
        <g aria-hidden="true" clipPath={`url(#${clipId})`} className="pointer-events-none">
          {numbers.map(({ value, turn, radius }, index) => {
            const point = pointOf(turn, radius);
            return (
              <text
                key={index}
                x={point.x}
                y={point.y}
                textAnchor="middle"
                dominantBaseline="central"
                className={styles.dialNumberOnHandle()}
              >
                {format(value, minutes)}
              </text>
            );
          })}
        </g>
      </g>
    </svg>
  );
}
