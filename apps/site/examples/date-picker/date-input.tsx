'use client';

import { CalendarDate } from '@internationalized/date';
import { Button, DatePicker, DateRangePicker, PickerDialog } from '@windmorph/react';
import { useState } from 'react';

/**
 * The modal date input: the modal picker opened in its typed mode with
 * `defaultMode="input"`, for a date that's quicker to type than to find, such as a date of
 * birth. The edit / calendar button in its header switches between typing and the calendar.
 * The typed mode is titled "Enter date" ("Enter dates" for a range); `labels.inputTitle`
 * words it for the task. A range types a start and an end date.
 * OK waits, through `onInvalidChange`, while a typed date is refused.
 */
export function DateInput() {
  // Which picker shows is kept apart from `open`: it stays while the dialog closes.
  const [picker, setPicker] = useState<'single' | 'range'>('single');
  const [open, setOpen] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const show = (next: 'single' | 'range') => {
    setPicker(next);
    setInvalid(false);
    setOpen(true);
  };
  const close = () => setOpen(false);
  return (
    <div className="flex flex-wrap gap-3">
      <Button variant="tonal" onPress={() => show('single')}>
        Enter your date of birth
      </Button>
      <Button variant="tonal" onPress={() => show('range')}>
        Enter a date range
      </Button>
      <PickerDialog
        aria-label={picker === 'range' ? 'Date range' : 'Date of birth'}
        open={open}
        onOpenChange={setOpen}
        onConfirm={close}
        dismissButton={
          <Button variant="text" onPress={close}>
            Cancel
          </Button>
        }
        confirmButton={
          <Button variant="text" onPress={() => !invalid && close()}>
            OK
          </Button>
        }
      >
        {picker === 'range' ? (
          <DateRangePicker defaultMode="input" onInvalidChange={setInvalid} />
        ) : (
          <DatePicker
            defaultMode="input"
            defaultValue={new CalendarDate(1990, 6, 21)}
            onInvalidChange={setInvalid}
            labels={{ inputTitle: 'Enter your date of birth' }}
          />
        )}
      </PickerDialog>
    </div>
  );
}
