'use client';

import { Button, TimeField, type Time } from '@windmorph/react';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';

/**
 * An optional time: an empty field can be saved, a text it refuses can't. `onChange` isn't called
 * for a refused text when the field held no time; `onInvalidChange` is. The field reads its text as
 * the focus leaves it, and a screen reader's click doesn't move the focus, so Save takes it first;
 * `flushSync` has the field answer before the next line.
 */
export function TimeFieldOptional() {
  const [saved, setSaved] = useState('nothing yet');
  // The latest answers. A ref, since state would still be this render's as Save reads it.
  const typed = useRef<{ time: Time | null; invalid: boolean }>({ time: null, invalid: false });
  return (
    <div className="flex flex-col items-start gap-4">
      <TimeField
        label="Reminder"
        onChange={(time) => {
          typed.current.time = time;
        }}
        onInvalidChange={(invalid) => {
          typed.current.invalid = invalid;
        }}
      />
      <Button
        onPress={({ target }) => {
          flushSync(() => (target as HTMLElement).focus());
          const { time, invalid } = typed.current;
          if (!invalid) setSaved(time?.toString() ?? 'no reminder');
        }}
      >
        Save
      </Button>
      <p className="text-body-medium text-on-surface-variant">Saved: {saved}</p>
    </div>
  );
}
