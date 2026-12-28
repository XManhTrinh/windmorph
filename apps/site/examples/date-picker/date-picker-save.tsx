'use client';

import { CalendarDate } from '@internationalized/date';
import { Button, DatePicker } from '@windmorph/react';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';

/**
 * A typed date beside a Save of the page's own. The picker reads a typed date as the focus leaves
 * it, and a screen reader's click doesn't move the focus, so Save takes it first; `flushSync` has
 * the picker answer before the next line. `onChange` only gives dates, so `onInvalidChange` says
 * when to save nothing: while the field shows a text it refuses, or none.
 */
export function DatePickerSave() {
  const [saved, setSaved] = useState(new CalendarDate(2030, 3, 14));
  // The latest answers. A ref, since state would still be this render's as Save reads it.
  const typed = useRef({ date: saved, invalid: false });
  return (
    <div className="flex min-w-0 flex-col items-start gap-4">
      <div className="w-[360px] max-w-full rounded-corner-extra-large bg-surface-container-high">
        <DatePicker
          defaultMode="input"
          defaultValue={saved}
          onChange={(date) => {
            typed.current.date = date;
          }}
          onInvalidChange={(invalid) => {
            typed.current.invalid = invalid;
          }}
          min={new CalendarDate(2030, 1, 1)}
        />
      </div>
      <Button
        onPress={({ target }) => {
          flushSync(() => (target as HTMLElement).focus());
          if (!typed.current.invalid) setSaved(typed.current.date);
        }}
      >
        Save
      </Button>
      <p className="text-body-medium text-on-surface-variant">Saved: {saved.toString()}</p>
    </div>
  );
}
