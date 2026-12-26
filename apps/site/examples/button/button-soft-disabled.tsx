'use client';

import { Button, TextField, Tooltip, TooltipTrigger } from '@windmorph/react';
import { useState } from 'react';

/**
 * `softDisabled` until there is something to send: the button looks disabled and does nothing, but
 * Tab still reaches it and its tooltip says what it waits for.
 */
export function ButtonSoftDisabled() {
  const [name, setName] = useState('');
  const isEmpty = name.trim() === '';
  return (
    <div className="flex flex-wrap items-center gap-4">
      <TextField label="Trip name" value={name} onChange={setName} />
      <TooltipTrigger disabled={!isEmpty}>
        <Button softDisabled={isEmpty} onPress={() => setName('')}>
          Create
        </Button>
        <Tooltip>Name the trip first</Tooltip>
      </TooltipTrigger>
    </div>
  );
}
