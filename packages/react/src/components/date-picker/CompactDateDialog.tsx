'use client';

import type { CalendarDate, DateValue } from '@internationalized/date';
import { useCallback, useState } from 'react';
import { Button } from '../button/Button';
import type { DateFieldClassNames, DateFieldLabels } from './DateField';
import { DatePicker } from './DatePicker';
import { PickerDialog } from './PickerDialog';
import { ClearDateContext } from './picker-dialog-context';
import type { DateOrder } from './date-format';

/** Props of a {@link CompactDateDialog}. */
export interface CompactDateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: CalendarDate | null;
  onCommit: (date: CalendarDate | null) => void;
  /** The field's `closeOnBack`, for the dialog. */
  closeOnBack: boolean;
  min: DateValue | undefined;
  max: DateValue | undefined;
  isDateUnavailable: ((date: DateValue) => boolean) | undefined;
  yearRange: [number, number];
  /** The field's `dateOrder`, for the picker's typed mode. */
  dateOrder?: DateOrder | undefined;
  labels: Partial<DateFieldLabels>;
  /** The field's calendar parts: `calendar` styles the dialog's surface here. */
  classNames: Pick<DateFieldClassNames, 'calendar' | 'menuButton' | 'weekday' | 'day' | 'item'>;
}

/**
 * A {@link DateField}'s calendar on a compact window: the modal date picker in a
 * full-screen dialog, editing a draft that Save (or Enter on a day) keeps and the close
 * button drops, as the docked calendar's OK and Cancel do. A typed date that's cleared saves no
 * date, as in the field itself. `DateField` loads this module
 * with `import()` only on compact windows, so a field on a wider window doesn't carry the
 * modal picker's code.
 */
export function CompactDateDialog({
  open,
  onOpenChange,
  value,
  onCommit,
  closeOnBack,
  min,
  max,
  isDateUnavailable,
  yearRange,
  dateOrder,
  labels,
  classNames,
}: CompactDateDialogProps) {
  const [draft, setDraft] = useState(value);
  // Each opening starts from the field's date (state adjusted while rendering, no effect).
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setDraft(value);
  }
  const clear = useCallback(() => setDraft(null), []);
  const confirm = () => {
    onCommit(draft);
    onOpenChange(false);
  };
  return (
    <PickerDialog
      aria-label={labels.calendar ?? 'Choose a date'}
      open={open}
      onOpenChange={onOpenChange}
      onConfirm={confirm}
      closeOnBack={closeOnBack}
      fullScreen="compact"
      {...(classNames.calendar && { classNames: { panel: classNames.calendar } })}
      dismissButton={
        <Button variant="text" onPress={() => onOpenChange(false)}>
          {labels.cancel ?? 'Cancel'}
        </Button>
      }
      confirmButton={
        <Button variant="text" onPress={confirm}>
          {labels.ok ?? 'OK'}
        </Button>
      }
    >
      <ClearDateContext value={clear}>
        <DatePicker
          value={draft}
          onChange={setDraft}
          min={min}
          max={max}
          isDateUnavailable={isDateUnavailable}
          yearRange={yearRange}
          {...(dateOrder !== undefined && { dateOrder })}
          labels={labels}
          classNames={{
            day: classNames.day,
            weekday: classNames.weekday,
            year: classNames.item,
            yearButton: classNames.menuButton,
          }}
        />
      </ClearDateContext>
    </PickerDialog>
  );
}
