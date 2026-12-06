import type { ComponentPropsWithRef, CSSProperties, Ref } from 'react';
import { cn } from '../../utils/cn';
import { mergeDataTokens } from '../../utils/merge-data-tokens';
import { CheckboxBox } from './checkbox-box';

export interface CheckboxIndicatorClassNames {
  /** The 18px box that draws the check mark or dash. */
  box?: string;
  /** The check or dash drawn in the box (an `<svg>` stroked with `currentColor`). */
  icon?: string;
}

interface CheckboxIndicatorOwnProps {
  /** Draws the box checked. @default false */
  checked?: boolean;
  /** Draws the dash (some, but not all, of a group); wins over `checked`. @default false */
  indeterminate?: boolean;
  /** Draws the disabled colours. @default false */
  disabled?: boolean;
  /** Draws the error colours. @default false */
  invalid?: boolean;
  /** Classes for the root `<span>`; consumer classes win. */
  className?: string;
  /** Classes for each part, by slot (the same keys as {@link Checkbox}'s). */
  classNames?: CheckboxIndicatorClassNames;
  /** Inline styles for the root `<span>`. */
  style?: CSSProperties;
  /** The root `<span>`. */
  ref?: Ref<HTMLSpanElement>;
}

export type CheckboxIndicatorProps = CheckboxIndicatorOwnProps &
  Omit<ComponentPropsWithRef<'span'>, keyof CheckboxIndicatorOwnProps | 'children'>;

/**
 * The M3 checkbox's box drawn alone: no input, no state layer, no touch target and nothing
 * for assistive tech (`aria-hidden`). For a larger control that is itself the checkbox, such
 * as a row of a list in selection mode that carries `role="checkbox"` (or
 * `aria-selected`) and `aria-checked`, so the list stays one Tab stop, as Compose's
 * `Checkbox(onCheckedChange = null)` inside a toggleable row. It draws the state it's given
 * with the checkbox's tokens (`--md-comp-checkbox-*`) and transitions; the control around it
 * owns the name, the state, the keys and the state layer. Anywhere a person checks the box
 * itself, use {@link Checkbox}.
 *
 * @example
 * <div role="checkbox" aria-checked={selected} tabIndex={0} onClick={toggle}>
 *   <CheckboxIndicator checked={selected} />
 *   Weekly report
 * </div>
 */
export function CheckboxIndicator({
  checked = false,
  indeterminate = false,
  disabled = false,
  invalid = false,
  className,
  classNames,
  ...props
}: CheckboxIndicatorProps) {
  return (
    <span
      {...props}
      aria-hidden="true"
      // The box's classes read these from their `group/control` ancestor, as in a Checkbox.
      data-checked={(checked && !indeterminate) || undefined}
      data-indeterminate={indeterminate || undefined}
      data-invalid={invalid || undefined}
      data-disabled={disabled || undefined}
      data-tokens={mergeDataTokens('md-comp-checkbox', props)}
      className={cn('group/control inline-flex shrink-0 align-middle', className)}
    >
      <CheckboxBox className={classNames?.box} iconClassName={classNames?.icon} />
    </span>
  );
}
