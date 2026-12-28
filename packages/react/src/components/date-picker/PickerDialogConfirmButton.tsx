'use client';

import { useContext } from 'react';
import { Button, type ButtonActionProps } from '../button/Button';
import { PickerDialogContext } from './picker-dialog-context';

export interface PickerDialogConfirmButtonProps extends Omit<
  ButtonActionProps,
  'onPress' | 'href' | 'render' | 'as' | 'toggle'
> {
  /** The M3 style. Dialog actions are text buttons. @default "text" */
  variant?: ButtonActionProps['variant'];
}

/**
 * The OK of a {@link PickerDialog}, for its `confirmButton`: as Enter and the full-screen Save do,
 * it reads what is typed first, then calls the dialog's `onConfirm`, if there is one, and closes it.
 * While the picker refuses what is typed the dialog stays open, with the error shown and the field
 * focused. So it needs no `onPress`: save in `onConfirm`.
 *
 * A `Button` that saves by itself can miss a date still being typed: a screen reader presses it
 * without the focus leaving the field, which is when the date is read.
 *
 * @example
 * <PickerDialog aria-label="Select date" onConfirm={() => setDate(draft)}
 *   confirmButton={<PickerDialogConfirmButton>OK</PickerDialogConfirmButton>}>
 *   <DatePicker value={draft} onChange={setDraft} />
 * </PickerDialog>
 */
export function PickerDialogConfirmButton({
  variant = 'text',
  ...props
}: PickerDialogConfirmButtonProps) {
  const dialog = useContext(PickerDialogContext);
  return <Button {...props} variant={variant} onPress={() => dialog?.requestConfirm()} />;
}
