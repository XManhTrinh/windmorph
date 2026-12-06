import { cn } from '../../utils/cn';
import { checkboxBoxSlots as slots } from './checkbox-box-slots';

/**
 * The drawn box and its check or dash, styled from a `group/control` ancestor's state
 * attributes. Shared with list items that are checkboxes and with `CheckboxIndicator`, so it
 * carries the checkbox's component tokens (`checkbox-tokens.ts`) itself, and joins its classes
 * without the checkbox's recipe, which would bring the selection controls' styles along.
 */
export function CheckboxBox({
  className,
  iconClassName,
}: {
  className?: string | undefined;
  iconClassName?: string | undefined;
}) {
  return (
    <span
      aria-hidden="true"
      data-tokens="md-comp-checkbox"
      data-slot="box"
      className={cn(slots.box, className)}
    >
      <svg viewBox="0 0 18 18" className={cn(slots.icon, iconClassName)}>
        <path d="M4.5 9 7.2 11.7 13.5 5.4" pathLength={1} className={cn(slots.mark, slots.check)} />
        <path d="M4.5 9H13.5" pathLength={1} className={cn(slots.mark, slots.dash)} />
      </svg>
    </span>
  );
}
