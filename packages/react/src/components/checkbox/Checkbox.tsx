'use client';

import type { AriaAttributes, CSSProperties, ReactNode, Ref } from 'react';
import {
  mergeProps,
  useCheckbox,
  useFocusRing,
  useHover,
  useObjectRef,
  type AriaCheckboxProps,
} from 'react-aria';
import { useToggleState } from 'react-stately';
import {
  SelectionControl,
  type SelectionControlClassNames,
} from '../../primitives/SelectionControl';
import type { ControlPlacement } from '../../primitives/selection-control-styles';
import { densityAttribute, type Density } from '../../tokens/density';
import { mergeDataTokens } from '../../utils/merge-data-tokens';
import { pickWidgetAria, splitRootProps, type WrapperRootDOMProps } from '../../utils/root-props';
import { useFormValue } from '../../utils/use-form-reset';
import { checkboxStyles } from './checkbox-styles';
import { useRippleHold } from '../../primitives/use-m3-interaction';
import { CheckboxBox } from './checkbox-box';

export interface CheckboxClassNames extends SelectionControlClassNames {
  /** The 18px box that draws the check mark or dash. */
  box?: string;
  /** The check or dash drawn in the box (an `<svg>` stroked with `currentColor`). */
  icon?: string;
}

/** React Aria names with an `is` prefix; we use the shorter HTML-style names. */
type RenamedAriaProps =
  | 'isSelected'
  | 'defaultSelected'
  | 'onChange'
  | 'isIndeterminate'
  | 'isDisabled'
  | 'isReadOnly'
  | 'isRequired'
  | 'isInvalid'
  | 'children'
  // Left out: the deprecated `validationState` (`invalid` replaces it) and React Aria's
  // `excludeFromTabOrder`: a checkbox that isn't a tab stop of its own sits inside a larger
  // control that is the checkbox, which draws `CheckboxIndicator` instead of a second input.
  | 'validationState'
  | 'excludeFromTabOrder';

interface CheckboxOwnProps
  extends
    Omit<AriaCheckboxProps, RenamedAriaProps>,
    Omit<WrapperRootDOMProps<HTMLLabelElement>, keyof AriaCheckboxProps>,
    // The input's own state attributes go to it, with React Aria's `aria-controls`.
    Pick<AriaAttributes, 'aria-expanded' | 'aria-required' | 'aria-invalid' | 'aria-readonly'> {
  /** Controlled checked state. */
  checked?: boolean;
  /**
   * Initial checked state when uncontrolled, and the one a reset of its form goes back to (React
   * resets a form once its action is done). Changed after a reset, it's shown too until the next
   * edit, as an `<input>`'s. @default false
   */
  defaultChecked?: boolean;
  /** Called when the user checks or unchecks the checkbox. */
  onCheckedChange?: (checked: boolean) => void;
  /**
   * Shows a dash, announced as mixed: some, but not all, of a group is checked. The checked
   * state underneath doesn't change. @default false
   */
  indeterminate?: boolean;
  /** Turns the checkbox off: it can't be changed or focused. @default false */
  disabled?: boolean;
  /** The checkbox can be focused but not changed. @default false */
  readOnly?: boolean;
  /**
   * The checkbox must be checked (`aria-required`; with `validationBehavior="native"`, the
   * form can't submit until it is). @default false
   */
  required?: boolean;
  /** Shows the error state. @default false */
  invalid?: boolean;
  /**
   * Web density, `0` to `-3`: each step takes 4px off the round state layer (40px at 0, 28px
   * at -3); the box stays 18px and the touch target 48px. Left out, the checkbox takes the
   * density of the nearest `ThemeProvider` or `ThemeScope`. M3 asks for density to be the
   * reader's choice rather than a default, so prefer setting it there, from a setting.
   * @default 0
   */
  density?: Density;
  /**
   * Where the box sits beside its label: `start` (before it) or `end` (after it, the label
   * growing to fill the row, as a settings row's). As `ListItem`'s `controlPlacement`.
   * With `end` the root carries `data-control-placement="end"`, for styling.
   * @default "start"
   */
  controlPlacement?: ControlPlacement;
  /** Classes for the root `<label>`, merged with `classNames.root`; consumer classes win. */
  className?: string;
  /** Classes for each part, by slot. `classNames.root` is merged with `className`. */
  classNames?: CheckboxClassNames;
  /** Inline styles for the root `<label>`. */
  style?: CSSProperties;
  /** The root `<label>`. Use `inputRef` for the checkbox input. */
  ref?: Ref<HTMLLabelElement>;
  /** Ref to the visually hidden checkbox `<input>`. */
  inputRef?: Ref<HTMLInputElement>;
}

/** A visible label, or an accessible name for a checkbox without one. */
type CheckboxLabel =
  | { children: ReactNode }
  | { children?: undefined; 'aria-label': string }
  | { children?: undefined; 'aria-labelledby': string };

export type CheckboxProps = CheckboxOwnProps & CheckboxLabel;

/**
 * M3 checkbox: checked, unchecked and indeterminate, with error and disabled states, a
 * drawn check mark, a 40px state layer and a 48px touch target. A visually hidden native
 * checkbox (React Aria `useCheckbox`) keeps forms, labels and assistive tech working.
 *
 * @example
 * <Checkbox defaultChecked name="terms" required>I accept the terms</Checkbox>
 */
export function Checkbox({
  checked,
  defaultChecked,
  onCheckedChange,
  indeterminate = false,
  disabled = false,
  readOnly,
  required,
  invalid,
  density,
  controlPlacement = 'start',
  className,
  classNames,
  style,
  ref,
  inputRef,
  children,
  ...otherProps
}: CheckboxProps) {
  // DOM attributes for the whole control go on the root; the rest goes to the input via React Aria.
  const { root: rootData, rest: ariaProps } = splitRootProps(otherProps, { wrapper: true });
  const domInputRef = useObjectRef(inputRef);
  const [value, setValue] = useFormValue(
    domInputRef,
    checked,
    defaultChecked ?? false,
    onCheckedChange,
  );
  const options: AriaCheckboxProps = {
    ...ariaProps,
    children,
    isSelected: value,
    defaultSelected: defaultChecked,
    onChange: setValue,
    isIndeterminate: indeterminate,
    isDisabled: disabled,
    isReadOnly: readOnly,
    isRequired: required,
    isInvalid: invalid,
  };
  const state = useToggleState(options);
  const { inputProps, labelProps, isSelected, isPressed, isInvalid } = useCheckbox(
    options,
    state,
    domInputRef,
  );
  const { focusProps, isFocusVisible } = useFocusRing();
  const { hoverProps, isHovered } = useHover({ isDisabled: disabled });

  const rippling = useRippleHold(isPressed && !disabled);
  const styles = checkboxStyles({ controlPlacement });

  return (
    <SelectionControl
      ref={ref}
      rootProps={mergeProps(labelProps, hoverProps)}
      inputProps={mergeProps(pickWidgetAria(ariaProps), inputProps, focusProps)}
      inputRef={domInputRef}
      // The box resolves the component tokens itself (list items draw it too); the root
      // is marked as well, so the tokens sit on the element that carries the state.
      rootData={{
        ...rootData,
        ...densityAttribute(density),
        'data-tokens': mergeDataTokens('md-comp-checkbox', rootData),
      }}
      state={{
        'data-checked': (isSelected && !indeterminate) || undefined,
        'data-indeterminate': indeterminate || undefined,
        'data-invalid': isInvalid || undefined,
        'data-disabled': disabled || undefined,
        'data-hovered': (isHovered && !disabled) || undefined,
        'data-pressed': (isPressed && !disabled) || undefined,
        'data-rippling': rippling || undefined,
        'data-focus-visible': isFocusVisible || undefined,
      }}
      styles={styles}
      controlPlacement={controlPlacement}
      className={className}
      classNames={classNames}
      style={style}
      indicator={<CheckboxBox className={classNames?.box} iconClassName={classNames?.icon} />}
    >
      {children}
    </SelectionControl>
  );
}
