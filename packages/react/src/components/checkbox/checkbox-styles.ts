import { selectionControlStyles } from '../../primitives/selection-control-styles';
import { tv, type VariantProps } from '../../utils/tv';
import { checkboxBoxSlots } from './checkbox-box-slots';

/*
 * Values follow Compose Material 3 (Checkbox.kt with M3 styling and CheckboxTokens): the
 * drawn box (`checkbox-box-slots.ts`), a 40px round state layer and a 48px touch target.
 * State layers follow the M3 spec: on-surface when unselected, primary when selected, inverted
 * while pressed, error when invalid (shared with radio buttons and switches in
 * `selectionControlStyles`). A consumer class (`classNames.box`) still wins in `cn()`.
 */

/** Variant definitions for {@link Checkbox}. */
export const checkboxStyles = tv({
  extend: selectionControlStyles,
  slots: { ...checkboxBoxSlots },
});

/**
 * The variants of {@link checkboxStyles}, for building on its styles. They are the recipe's keys, not
 * component props: their names (`hasIcon`, `isOpen`…) follow the classes and may change.
 */
export type CheckboxStyleProps = VariantProps<typeof checkboxStyles>;
