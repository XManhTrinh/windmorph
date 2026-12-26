'use client';

import { CalendarDate } from '@internationalized/date';
import { Button, DatePicker } from '@windmorph/react';
import { useState } from 'react';

/**
 * A typed date beside a Save of the page's own. `onChange` only gives dates, so `onInvalidChange`
 * holds the Save back while the field shows a text it refuses, or none. The button stays enabled:
 * the press that leaves the field is also what reads the date just typed.
 */
export function DatePickerSave() {
  const [date, setDate] = useState(new CalendarDate(2030, 3, 14));
  const [invalid, setInvalid] = useState(false);
  const [saved, setSaved] = useState(date);
  return (
    <div className="flex min-w-0 flex-col items-start gap-4">
      <div className="w-[360px] max-w-full rounded-corner-extra-large bg-surface-container-high">
        <DatePicker
          defaultMode="input"
          value={date}
          onChange={setDate}
          onInvalidChange={setInvalid}
          min={new CalendarDate(2030, 1, 1)}
        />
      </div>
      <Button onPress={() => !invalid && setSaved(date)}>Save</Button>
      <p className="text-body-medium text-on-surface-variant">Saved: {saved.toString()}</p>
    </div>
  );
}
