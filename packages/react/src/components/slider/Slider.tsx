'use client';

import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';
import {
  mergeProps,
  useFocusRing,
  useLocale,
  useObjectRef,
  useSlider,
  useSliderThumb,
  VisuallyHidden,
} from 'react-aria';
import { useSliderState, type SliderState } from 'react-stately';
import { useLabels } from '../labels/use-labels';
import { DomDirectionLocale } from '../../primitives/DomDirectionLocale';
import { usePageNumberFormatter } from '../../primitives/use-page-number-formatter';
import { hasModifier } from '../../utils/has-modifier';
import { cn } from '../../utils/cn';
import { mergeDataTokens } from '../../utils/merge-data-tokens';
import { splitRootProps, type RootDOMProps } from '../../utils/root-props';
import { useFormValue } from '../../utils/use-form-reset';
import { plainKeys, useIgnoredNativeStep } from './slider-modifier-keys';
import { sliderArrowRaises, sliderThumbInputProps } from './slider-thumb-input';
import { useSliderTouchTrack } from './use-slider-touch-track';
import {
  iconSizeWhenFits,
  movedStartIcon,
  segmentLength,
  stopFractions,
  trackGeometry,
  type TrackSegment,
} from './slider-geometry';
import { sliderStyles, type SliderOrientation, type SliderSize } from './slider-styles';

export interface SliderClassNames {
  /** The outer element. */
  root?: string;
  /** The track, holding the active and inactive segments and the stop indicators. */
  track?: string;
  /** Each active track segment (the filled part, from the start or the centre). */
  activeTrack?: string;
  /** Each inactive track segment. */
  inactiveTrack?: string;
  /** The stop indicators: at the track's ends, and at every step with `ticks`. */
  stop?: string;
  /** The inset icons (`leadingIcon`, `trailingIcon`). */
  icon?: string;
  /** Each thumb, the pressable area around its handle. */
  thumb?: string;
  /** The handle bar drawn inside each thumb. */
  handle?: string;
  /** The value indicator above a thumb (`valueLabel`). */
  label?: string;
}

/** A slider needs a name: `aria-label`, or `aria-labelledby` pointing at a visible label. */
type Naming =
  | {
      /** Accessible name when there's no visible label. */
      'aria-label': string;
    }
  | {
      /** The id of the visible label that names the slider. */
      'aria-labelledby': string;
    };

interface SliderCommonProps extends RootDOMProps {
  /** The track's thickness, from XS (a 16px track) to XL. @default "xs" */
  size?: SliderSize;
  /**
   * The direction the slider runs. Vertical sliders run bottom to top and default to 240px
   * tall. @default "horizontal"
   */
  orientation?: SliderOrientation;
  /** The lowest value. @default 0 */
  min?: number;
  /** The highest value. @default 100 */
  max?: number;
  /** The amount the value changes by in one step. @default 1 */
  step?: number;
  /**
   * Discrete: show a stop indicator at every step (use a coarse `step`). With a `step` that
   * doesn't divide the range, the last one marks the last whole step, the highest value the
   * slider takes, short of the end of the track; prefer one that does. @default false
   */
  ticks?: boolean;
  /** Turns the slider off: it can't be moved or focused. @default false */
  disabled?: boolean;
  /** Show the value above the thumb while it is dragged or keyboard-focused. @default false */
  valueLabel?: boolean;
  /**
   * Formats the value for the value indicator, and for assistive tech unless `valueText` says
   * it in words.
   */
  formatOptions?: Intl.NumberFormatOptions;
  /**
   * The value in words for assistive technology, each thumb's `aria-valuetext`, where a number
   * format can't say it (a time: `(seconds) => '1 minute 23 seconds of 10 minutes'`), given the
   * thumb's index too (0, or 1 for a range's end). Without it the value is read as
   * `formatOptions` formats it; the value indicator keeps that format.
   */
  valueText?: (value: number, index: number) => string;
  /** Form field name (one hidden input per thumb). */
  name?: string;
  /** The id of the slider's root, its `group` (an error summary can link to it). */
  id?: string;
  /** Ref to the root `<div>` element. */
  ref?: Ref<HTMLDivElement>;
  /** Classes for the root element, merged with `classNames.root`; consumer classes win. */
  className?: string;
  /** Inline styles for the root element. */
  style?: CSSProperties;
  /** Classes for each part, by slot. `classNames.root` is merged with `className`. */
  classNames?: SliderClassNames;
  /** `data-*` attributes, like the other DOM attributes, go to the root. */
  [data: `data-${string}`]: string | number | boolean | undefined;
}

export type SliderProps = SliderCommonProps &
  Naming & {
    /** The value (controlled). */
    value?: number;
    /**
     * The initial value when uncontrolled, and the one a reset of its form goes back to (React
     * resets a form once its action is done). Changed after a reset, it's shown too until the next
     * edit, as an `<input>`'s. @default min
     */
    defaultValue?: number;
    /** Called as the value changes, while dragging too. */
    onChange?: (value: number) => void;
    /** Called when the user stops dragging or releases a key. */
    onChangeEnd?: (value: number) => void;
    /**
     * Fill the track from its centre (for values around a midpoint). M3 doesn't use inset
     * icons on centred sliders, so `leadingIcon` and `trailingIcon` are ignored. @default false
     */
    centered?: boolean;
    /**
     * An icon inside the active track at its start (sizes md and up; ignored, with a dev
     * warning, on xs and sm). When the active track is too short for it, it moves to the
     * start of the inactive track.
     */
    leadingIcon?: ReactNode;
    /** An icon inside the inactive track at its end (sizes md and up; ignored on xs and sm). */
    trailingIcon?: ReactNode;
  };

export interface RangeSliderLabels {
  /** Name of the start thumb. @default "Minimum" */
  start: string;
  /** Name of the end thumb. @default "Maximum" */
  end: string;
}

const DEFAULT_LABELS: RangeSliderLabels = { start: 'Minimum', end: 'Maximum' };

export type RangeSliderProps = SliderCommonProps &
  Naming & {
    /** The range, as `[start, end]` (controlled). */
    value?: [number, number];
    /**
     * The initial range when uncontrolled, and the one a reset of its form goes back to (React
     * resets a form once its action is done). Changed after a reset, it's shown too until the next
     * edit, as an `<input>`'s. @default [min, max]
     */
    defaultValue?: [number, number];
    /** Called as the range changes, while dragging too. */
    onChange?: (value: [number, number]) => void;
    /** Called when the user stops dragging or releases a key. */
    onChangeEnd?: (value: [number, number]) => void;
    /**
     * Words the range slider announces (its thumbs' names), with English defaults.
     * A {@link LabelsProvider} sets them for the whole app.
     */
    labels?: Partial<RangeSliderLabels>;
  };

/**
 * M3 Expressive slider: XS–XL sizes, horizontal or vertical, continuous or discrete with
 * stop indicators, optionally centred, with inset icons and a value indicator. Arrow keys,
 * Page Up / Down and Home / End adjust it (mirrored in RTL).
 *
 * @example
 * <Slider aria-label="Volume" size="md" leadingIcon={<VolumeIcon />} defaultValue={40} />
 */
export function Slider(props: SliderProps) {
  return (
    <DomDirectionLocale>
      {(directionRef) => <SliderRoot {...props} range={false} directionRef={directionRef} />}
    </DomDirectionLocale>
  );
}

/**
 * M3 Expressive range slider: two thumbs selecting a range, with the same sizes,
 * orientations and discrete stops as {@link Slider}.
 *
 * @example
 * <RangeSlider aria-label="Price" defaultValue={[20, 80]} />
 */
export function RangeSlider(props: RangeSliderProps) {
  return (
    <DomDirectionLocale>
      {(directionRef) => <SliderRoot {...props} range directionRef={directionRef} />}
    </DomDirectionLocale>
  );
}

type RootProps = (SliderProps | RangeSliderProps) & {
  range: boolean;
  directionRef: (element: HTMLElement | null) => void;
};

function SliderRoot(props: RootProps) {
  const {
    size = 'xs',
    orientation = 'horizontal',
    min = 0,
    max = 100,
    step = 1,
    ticks = false,
    disabled = false,
    valueLabel = false,
    formatOptions,
    valueText,
    name,
    id,
    ref,
    className,
    style,
    classNames,
    range,
    directionRef,
    value,
    defaultValue,
    onChange,
    onChangeEnd,
    ...rest
  } = props;
  const {
    centered = false,
    leadingIcon: startIconProp,
    trailingIcon: endIconProp,
  } = props as SliderProps;
  // M3: only M, L and XL standard sliders take inset icons ("Avoid adding inset icons to XS
  // or S"; none on centred sliders).
  const iconSize = size === 'md' || size === 'lg' || size === 'xl';
  const startIcon = iconSize && !centered ? startIconProp : undefined;
  const endIcon = iconSize && !centered ? endIconProp : undefined;
  const labels = useLabels('RangeSlider', DEFAULT_LABELS, (props as RangeSliderProps).labels);
  // The root is the slider's group: its DOM attributes join the hook's.
  const { root: data, rest: labelling } = splitRootProps(rest);
  // The naming attributes: the name goes to the group and each thumb (React Aria), and the
  // description, details and error message to each thumb's input, which takes focus.
  const {
    'aria-label': label,
    'aria-labelledby': labelledBy,
    'aria-describedby': describedBy,
    'aria-details': details,
    'aria-errormessage': errorMessage,
  } = labelling as {
    'aria-label'?: string;
    'aria-labelledby'?: string;
    'aria-describedby'?: string;
    'aria-details'?: string;
    'aria-errormessage'?: string;
  };

  // The page's locale: React Aria's, in a region laid out the other way, is the locale in another
  // script, which writes `es-MX`'s 0.5 as plain `es`'s 0,5.
  const numberFormatter = usePageNumberFormatter(formatOptions);
  // React Stately works with arrays; a single slider wraps and unwraps its number.
  const wrap = (v: number | [number, number] | undefined) =>
    v === undefined ? undefined : Array.isArray(v) ? v : [v];
  const unwrap = (v: number[]) => (range ? (v as [number, number]) : v[0]!);
  const start = wrap(defaultValue) ?? (range ? [min, max] : [min]);
  const rootRef = useObjectRef(ref);
  // A reset of the form sets both thumbs at once: React Aria's moves one after the other, each
  // held by where the other still is.
  const [values, setValues] = useFormValue<number[]>(
    rootRef,
    wrap(value),
    start,
    onChange && ((v) => (onChange as (x: unknown) => void)(unwrap(v))),
  );
  const ariaProps = {
    id,
    minValue: min,
    maxValue: max,
    step,
    orientation,
    isDisabled: disabled,
    'aria-label': label,
    'aria-labelledby': labelledBy,
    'aria-describedby': describedBy,
    'aria-details': details,
    value: values,
    defaultValue: start,
    onChange: setValues,
    onChangeEnd: onChangeEnd && ((v: number[]) => (onChangeEnd as (x: unknown) => void)(unwrap(v))),
  };
  const state = useSliderState({ ...ariaProps, numberFormatter });
  const trackRef = useRef<HTMLDivElement>(null);
  const { groupProps, trackProps } = useSlider(ariaProps, state, trackRef);
  const { direction } = useLocale();
  const tickFractions = ticks ? stopFractions(min, max, step) : [];
  const touchTrackProps = useSliderTouchTrack(plainKeys(trackProps), {
    state,
    trackRef,
    orientation,
    direction,
    disabled,
    discrete: tickFractions.length > 0,
  });

  const fractions = state.values.map((_, index) => state.getThumbPercent(index));
  const geometry = trackGeometry({ fractions, ticks: tickFractions, centered: centered && !range });
  const styles = sliderStyles({ size, orientation });
  if (process.env.NODE_ENV !== 'production' && (startIconProp != null || endIconProp != null)) {
    if (centered) {
      console.warn(
        'Slider: inset icons are not used on centred sliders (M3), so they are ignored.',
      );
    } else if (!iconSize) {
      console.warn('Slider: inset icons need size md, lg or xl (M3), so they are ignored.');
    }
  }
  if (process.env.NODE_ENV !== 'production' && range && orientation === 'vertical') {
    console.warn('RangeSlider: M3 advises against vertical range sliders.');
  }
  const activeSegment = geometry.segments.find((segment) => segment.icon === 'start');
  const moved =
    activeSegment && startIcon != null && movedStartIcon(activeSegment, geometry.thumbs[0]!);

  return (
    <div
      {...mergeProps(data, groupProps)}
      ref={(element) => {
        rootRef.current = element;
        directionRef(element);
      }}
      style={style}
      data-tokens={mergeDataTokens('md-comp-slider', data)}
      data-size={size}
      data-orientation={orientation}
      data-disabled={disabled || undefined}
      className={styles.root({ class: cn(classNames?.root, className) })}
    >
      <div
        {...touchTrackProps}
        ref={trackRef}
        className={styles.track({ class: classNames?.track })}
      >
        {geometry.segments.map((segment, index) => (
          <Segment
            key={index}
            segment={segment}
            styles={styles}
            classNames={classNames}
            icon={
              segment.icon === 'start' ? startIcon : segment.icon === 'end' ? endIcon : undefined
            }
          />
        ))}
        {moved && (
          <span
            aria-hidden="true"
            data-moved-icon=""
            style={{ marginInlineStart: moved.start, inlineSize: moved.size }}
            className={styles.movedIcon({ class: classNames?.icon })}
          >
            {startIcon}
          </span>
        )}
        {geometry.ticks.map((tick, index) => (
          <span
            key={index}
            aria-hidden="true"
            data-slot="stop-indicator"
            data-active={tick.active || undefined}
            style={{ marginInlineStart: `calc(${tick.at} - 2px)` }}
            className={styles.tick({ class: classNames?.stop })}
          />
        ))}
        {geometry.thumbs.map((at, index) => (
          <Thumb
            key={index}
            index={index as 0 | 1}
            at={at}
            state={state}
            trackRef={trackRef}
            name={name}
            groupId={groupProps.id}
            labelledBy={labelledBy}
            label={range ? (index === 0 ? labels.start : labels.end) : undefined}
            errorMessage={errorMessage}
            valueLabel={valueLabel}
            valueText={valueText}
            styles={styles}
            classNames={classNames}
          />
        ))}
      </div>
    </div>
  );
}

function Segment({
  segment,
  styles,
  classNames,
  icon,
}: {
  segment: TrackSegment;
  styles: ReturnType<typeof sliderStyles>;
  classNames: SliderClassNames | undefined;
  icon: ReactNode;
}) {
  const radius = {
    borderStartStartRadius: segment.startRadius,
    borderEndStartRadius: segment.startRadius,
    borderStartEndRadius: segment.endRadius,
    borderEndEndRadius: segment.endRadius,
  };
  // Inset icons sit 10px inside and show only when the segment fits them (MDC).
  const iconBox = (
    <span
      aria-hidden="true"
      style={{
        inlineSize: iconSizeWhenFits('100%'),
        marginInlineStart: segment.icon === 'start' ? '10px' : 'auto',
        marginInlineEnd: segment.icon === 'end' ? '10px' : undefined,
      }}
      className={styles.icon({ class: classNames?.icon })}
    >
      {icon}
    </span>
  );
  // Stop indicators sit a corner's length in from the track's ends.
  const stop = (at: 'start' | 'end') => (
    <span
      aria-hidden="true"
      data-slot="stop-indicator"
      style={
        at === 'start'
          ? { marginInlineStart: 'calc(var(--m3-slider-corner) - 2px)' }
          : { marginInlineStart: 'auto', marginInlineEnd: 'calc(var(--m3-slider-corner) - 2px)' }
      }
      className={styles.stop({ class: classNames?.stop })}
    />
  );
  return (
    <span
      data-tone={segment.tone}
      data-slot={`${segment.tone}-track`}
      style={{ marginInlineStart: segment.start, inlineSize: segmentLength(segment), ...radius }}
      className={styles.segment({
        class: segment.tone === 'active' ? classNames?.activeTrack : classNames?.inactiveTrack,
      })}
    >
      {segment.stopAtStart && stop('start')}
      {icon != null && iconBox}
      {/* An end icon takes the stop indicator's place. */}
      {segment.stopAtEnd && icon == null && stop('end')}
    </span>
  );
}

function Thumb({
  index,
  at,
  state,
  trackRef,
  name,
  groupId,
  labelledBy,
  label,
  errorMessage,
  valueLabel,
  valueText,
  styles,
  classNames,
}: {
  index: 0 | 1;
  at: string;
  state: SliderState;
  trackRef: RefObject<HTMLDivElement | null>;
  name?: string;
  /** The id of the slider's group, which React Aria names every thumb by. */
  groupId?: string;
  /** The ids that name the group (`aria-labelledby`), when it's named by a visible label. */
  labelledBy?: string;
  label?: string;
  errorMessage?: string;
  valueLabel: boolean;
  valueText: ((value: number, index: number) => string) | undefined;
  styles: ReturnType<typeof sliderStyles>;
  classNames?: SliderClassNames;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { thumbProps, inputProps, isDragging } = useSliderThumb(
    { index, trackRef, inputRef, name, 'aria-label': label, 'aria-errormessage': errorMessage },
    state,
  );
  const thumbInputProps = {
    ...sliderThumbInputProps(inputProps, { state, index, groupId, labelledBy }),
    'aria-valuetext': valueText
      ? valueText(state.values[index]!, index)
      : inputProps['aria-valuetext'],
  };
  const ignoredNativeStep = useIgnoredNativeStep();
  const { focusProps, isFocusVisible } = useFocusRing();
  const { direction } = useLocale();
  // M3: "Space & Arrows — Increase and decrease the value by one interval", so arrows step
  // by React Aria's page size while Space is held (as Shift + arrows already do).
  const [spaceHeld, setSpaceHeld] = useState(false);
  const intervalKeys = {
    onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
      if (hasModifier(event)) return;
      if (event.key === ' ') {
        event.preventDefault();
        setSpaceHeld(true);
        return;
      }
      const increase = sliderArrowRaises(event.key, direction);
      if (!spaceHeld || increase === undefined) return;
      event.preventDefault();
      event.stopPropagation();
      state.setThumbDragging(index, true);
      if (increase) state.incrementThumb(index, state.pageSize);
      else state.decrementThumb(index, state.pageSize);
      state.setThumbDragging(index, false);
    },
    onKeyUp: (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === ' ') setSpaceHeld(false);
    },
    onBlur: () => setSpaceHeld(false),
  };
  // The handle narrows to 2px while it is pressed or dragged (M3), or keyboard-focused.
  const active = isDragging || isFocusVisible;
  return (
    <>
      <div
        {...plainKeys(thumbProps)}
        {...ignoredNativeStep}
        data-thumb={index}
        data-focus-visible={isFocusVisible || undefined}
        data-dragging={isDragging || undefined}
        style={{ marginInlineStart: `calc(${at} - 2px)` }}
        className={styles.thumb({ class: classNames?.thumb })}
      >
        <span
          data-slot="handle"
          data-active={active || undefined}
          className={styles.handle({ class: classNames?.handle })}
        />
        <VisuallyHidden>
          <input ref={inputRef} {...mergeProps(thumbInputProps, focusProps, intervalKeys)} />
        </VisuallyHidden>
      </div>
      {valueLabel && (isDragging || isFocusVisible) && (
        <span aria-hidden="true" style={{ marginInlineStart: at }} className={styles.labelAnchor()}>
          <span data-slot="value-indicator" className={styles.label({ class: classNames?.label })}>
            {state.getThumbValueLabel(index)}
          </span>
        </span>
      )}
    </>
  );
}
