'use client';

import { useContext } from 'react';
import { Button } from '../button/Button';
import { PickerDialogContext } from './picker-dialog-context';

/**
 * The OK of the library's own picker dialogs, for {@link PickerDialog}'s `confirmButton`: it asks
 * the typed fields first, as Enter and the full-screen Save do, then saves and closes.
 */
export function PickerDialogOk({ children }: { children: string }) {
  const dialog = useContext(PickerDialogContext);
  return (
    <Button variant="text" onPress={() => dialog?.requestConfirm()}>
      {children}
    </Button>
  );
}
