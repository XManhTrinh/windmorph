'use client';

import { IconButton } from '@windmorph/react';
import { useState } from 'react';
import { RefreshIcon } from '../../components/icons';

/**
 * `softDisabled` once the action has run: the button looks disabled and does nothing, but keeps
 * keyboard focus and its tooltip.
 */
export function IconButtonSoftDisabled() {
  const [isFresh, setFresh] = useState(false);
  return (
    <IconButton
      variant="tonal"
      icon={<RefreshIcon />}
      aria-label={isFresh ? 'Up to date' : 'Refresh'}
      softDisabled={isFresh}
      onPress={() => setFresh(true)}
    />
  );
}
