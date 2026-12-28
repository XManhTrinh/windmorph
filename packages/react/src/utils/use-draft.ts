import { useState } from 'react';

/**
 * What a field's own picker edits until its OK. It's the field's `value` until something is picked,
 * and again with each opening and as `restart` changes (the app gave the field another value, as
 * `useAppChanges` counts them): OK would save the earlier choice over it.
 */
export function useDraft<T>(
  value: T,
  restart: unknown,
  open = true,
): [draft: T, setDraft: (draft: T) => void, isPicked: boolean] {
  const [picked, setPicked] = useState<{ draft: T } | null>(null);
  const [startedFrom, setStartedFrom] = useState({ restart, open });
  if (restart !== startedFrom.restart || open !== startedFrom.open) {
    setStartedFrom({ restart, open });
    // As it closes, it keeps showing what was picked.
    if (open) setPicked(null);
  }
  return [picked ? picked.draft : value, (draft) => setPicked({ draft }), picked !== null];
}
