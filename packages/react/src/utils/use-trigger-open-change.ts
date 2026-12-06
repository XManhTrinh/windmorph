'use client';

import { useEffect, useRef } from 'react';

/**
 * Calls a surface's own `onOpenChange` as the trigger it sits in opens and closes it. A dialog
 * in a `DialogTrigger` (or a sheet in a `SheetTrigger`) follows the trigger's state, so its own
 * `onOpenChange` heard nothing; a component built on it (an app's, or one that asks before
 * closing) then missed Cancel, Escape and Back. `open` is the trigger's state, or `undefined`
 * outside a trigger, where the surface's own state already calls it. Never on mount.
 */
export function useTriggerOpenChange(
  open: boolean | undefined,
  onOpenChange: ((open: boolean) => void) | undefined,
) {
  const onOpenChangeRef = useRef(onOpenChange);
  useEffect(() => {
    onOpenChangeRef.current = onOpenChange;
  });
  const seen = useRef(open);
  useEffect(() => {
    if (open === undefined || seen.current === open) {
      seen.current = open;
      return;
    }
    seen.current = open;
    onOpenChangeRef.current?.(open);
  }, [open]);
}
