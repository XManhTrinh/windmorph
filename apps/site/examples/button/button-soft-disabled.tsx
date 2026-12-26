'use client';

import { Button, TextField } from '@windmorph/react';
import { useId, useState } from 'react';

/**
 * `softDisabled` until there is something to send: the button looks disabled and does nothing, but
 * Tab still reaches it, and the text beside it, its description, says what it waits for.
 */
export function ButtonSoftDisabled() {
  const [name, setName] = useState('');
  const reasonId = useId();
  const isEmpty = name.trim() === '';
  return (
    <div className="flex flex-wrap items-center gap-4">
      <TextField label="Trip name" value={name} onChange={setName} />
      <Button
        softDisabled={isEmpty}
        aria-describedby={isEmpty ? reasonId : undefined}
        onPress={() => setName('')}
      >
        Create
      </Button>
      {isEmpty && (
        <span id={reasonId} className="text-body-medium text-on-surface-variant">
          Name the trip first
        </span>
      )}
    </div>
  );
}
