'use client';

import { createContext } from 'react';

/** What a {@link PickerDialog} offers the picker inside it, and its confirm button. */
export interface PickerDialogContextValue {
  /**
   * Confirms once the picker's latest value has rendered: calls `onConfirm`, if there is one, then
   * closes the dialog. Held, with the dialog open, while one of the checks says so.
   */
  requestConfirm: () => void;
  /**
   * `requestConfirm` for the picker's own keys, in a dialog with `onConfirm`: Enter on a day (or in
   * a date field) closes the dialog and saves, as the M3 keyboard table asks.
   */
  confirmFromPicker: (() => void) | undefined;
  /**
   * Adds a typed field's check, asked before each confirm: `false` for a field whose text gives
   * no date while its picker still holds the one before it. The field then shows its error and
   * takes focus. Returns what removes it.
   */
  addCheck: (check: () => boolean) => () => void;
}

export const PickerDialogContext = createContext<PickerDialogContextValue | null>(null);

/**
 * Takes "no date" from a {@link DatePicker}'s cleared field, for a dialog of the library's that
 * can save it (`DateField`'s on compact windows): the picker's own `onChange` only gives dates.
 */
export const ClearDateContext = createContext<(() => void) | null>(null);
