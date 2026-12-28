'use client';

import type { CalendarDate, DateValue } from '@internationalized/date';
import { useDraft } from '../../utils/use-draft';
import { Button } from '../button/Button';
import type { DateFieldClassNames, DateFieldLabels } from './DateField';
import { DatePicker } from './DatePicker';
import { PickerDialog } from './PickerDialog';
import { PickerDialogConfirmButton } from './PickerDialogConfirmButton';
import { ClearDateContext } from './picker-dialog-context';
import type { DateOrder } from './date-format';

/** Props of a {@link CompactDateDialog}. */
export interface CompactDateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: CalendarDate | null;
  onCommit: (date: CalendarDate | null) => void;
  /** How often the app has given the field another value (`useAppChanges`). */
  appChanges: number;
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
  appChanges,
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
  const [draft, setDraft] = useDraft(value, appChanges, open);
  const clear = () => setDraft(null);
  return (
    <PickerDialog
      aria-label={labels.calendar ?? 'Choose a date'}
      open={open}
      onOpenChange={onOpenChange}
      onConfirm={() => onCommit(draft)}
      closeOnBack={closeOnBack}
      fullScreen="compact"
      {...(classNames.calendar && { classNames: { panel: classNames.calendar } })}
      dismissButton={
        <Button variant="text" onPress={() => onOpenChange(false)}>
          {labels.cancel ?? 'Cancel'}
        </Button>
      }
      confirmButton={<PickerDialogConfirmButton>{labels.ok ?? 'OK'}</PickerDialogConfirmButton>}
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
