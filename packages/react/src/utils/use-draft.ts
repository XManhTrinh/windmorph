import { useState, type Dispatch, type SetStateAction } from 'react';

/**
 * What a field's own picker edits until its OK: a copy of the field's `value`. It starts over with
 * each opening, and when the app gives the field another value meanwhile, compared by its text and
 * not by the object: OK would save the earlier one over it.
 */
export function useDraft<T extends object>(
  value: T | null,
  open = true,
): [T | null, Dispatch<SetStateAction<T | null>>] {
  const [draft, setDraft] = useState(value);
  const from = open ? String(value) : 'closed';
  const [startedFrom, setStartedFrom] = useState(from);
  if (from !== startedFrom) {
    setStartedFrom(from);
    if (open) setDraft(value);
  }
  return [draft, setDraft];
}
