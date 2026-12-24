'use client';

import { useEffect, useInsertionEffect, useLayoutEffect, useRef, type RefObject } from 'react';

/**
 * Calls `onReset` when the form `input` is in is reset (its reset button, `form.reset()`, a form
 * action done), unless the app stops the reset. The browser only puts the input's text back; a
 * field that keeps a value beside its text has to follow. As in React's own `<input defaultValue>`,
 * a new default is shown until the next edit too, so `onReset` is called again for it: what a save
 * brings may come after the reset.
 *
 * React Aria's text field answers a reset too, by calling its `onChange` with the text it first
 * had. The returned ref is `true` while the reset is under way, for the field to leave that out:
 * it comes before the app can stop the reset, and a controlled value isn't the form's to change.
 */
export function useFormReset(
  input: RefObject<HTMLInputElement | HTMLTextAreaElement | null>,
  onReset: () => void,
  value: { toString(): string } | null,
  defaultValue: { toString(): string } | null | undefined,
) {
  const held = value?.toString() ?? '';
  const initial = defaultValue?.toString() ?? '';
  const resetting = useRef(false);
  const latest = useRef({ onReset, initial });
  // React resets a `<form action>` in the commit that brings the `defaultValue` its action gave,
  // before that commit's layout and passive effects: in those, the reset would still find the
  // default from before, and put a date back over the one just saved.
  useInsertionEffect(() => {
    latest.current = { onReset, initial };
  });
  // The default a reset left in the field, until the person edits it (types, or picks another).
  const shown = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (shown.current === null || shown.current === initial) return;
    const isEdited = held !== shown.current;
    shown.current = isEdited ? null : initial;
    if (!isEdited) latest.current.onReset();
  }, [held, initial]);
  useEffect(() => {
    const element = input.current;
    // Heard above the form, on its way down before anything on the form itself, and on its way up
    // once the app has had its say: React calls `onReset` at its root.
    const root = element?.getRootNode();
    const isOwn = (event: Event) => element?.form != null && event.target === element.form;
    const start = (event: Event) => {
      if (isOwn(event)) resetting.current = true;
    };
    const finish = (event: Event) => {
      if (!isOwn(event)) return;
      resetting.current = false;
      if (event.defaultPrevented) return;
      shown.current = latest.current.initial;
      latest.current.onReset();
    };
    // A reset the app kept from coming up ends here: an edit is never taken for part of it.
    const end = () => {
      resetting.current = false;
    };
    const edit = () => {
      end();
      shown.current = null;
    };
    root?.addEventListener('reset', start, true);
    root?.addEventListener('reset', finish);
    element?.addEventListener('input', edit);
    element?.addEventListener('change', end);
    return () => {
      root?.removeEventListener('reset', start, true);
      root?.removeEventListener('reset', finish);
      element?.removeEventListener('input', edit);
      element?.removeEventListener('change', end);
    };
  }, [input]);
  return resetting;
}
