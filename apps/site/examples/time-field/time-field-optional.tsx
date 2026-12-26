'use client';

import { Button, TimeField, type Time } from '@windmorph/react';
import { useState } from 'react';

/**
 * An optional time: an empty field can be saved, a text it refuses can't. `onChange` isn't called
 * for a refused text when the field held no time; `onInvalidChange` is.
 */
export function TimeFieldOptional() {
  const [reminder, setReminder] = useState<Time | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [saved, setSaved] = useState('nothing yet');
  return (
    <div className="flex flex-col items-start gap-4">
      <TimeField
        label="Reminder"
        value={reminder}
        onChange={setReminder}
        onInvalidChange={setInvalid}
      />
      <Button onPress={() => !invalid && setSaved(reminder?.toString() ?? 'no reminder')}>
        Save
      </Button>
      <p className="text-body-medium text-on-surface-variant">Saved: {saved}</p>
    </div>
  );
}
