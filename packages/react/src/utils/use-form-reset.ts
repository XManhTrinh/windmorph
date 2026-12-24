'use client';

import { useEffect, useRef, type RefObject } from 'react';

/**
 * Calls `onReset` when the form `input` is in is reset (its reset button, `form.reset()`, a form
 * action done), unless the app stops the reset. The browser only puts the input's text back; a
 * field that keeps a value beside its text has to follow.
 */
export function useFormReset(
  input: RefObject<HTMLInputElement | HTMLTextAreaElement | null>,
  onReset: () => void,
) {
  const latest = useRef(onReset);
  useEffect(() => {
    latest.current = onReset;
  });
  useEffect(() => {
    const form = input.current?.form;
    const handle = (event: Event) => {
      if (!event.defaultPrevented) latest.current();
    };
    form?.addEventListener('reset', handle);
    return () => form?.removeEventListener('reset', handle);
  }, [input]);
}
