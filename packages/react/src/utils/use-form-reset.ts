'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useControlledState } from 'react-stately/useControlledState';

type NativeControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** The native controls a field is made of: the element itself, a group's radios, or what it holds. */
function nativeControls(element: Element | null): NativeControl[] {
  if (!element) return [];
  if ('form' in element) return [element as NativeControl];
  if (!element.matches('[role="radiogroup"]'))
    return [...element.querySelectorAll<NativeControl>('select, input')];
  // An option can hold a field of its own, another group of radios too.
  return [...element.querySelectorAll<HTMLInputElement>('input[type="radio"]')].filter(
    (radio) => radio.closest('[role="radiogroup"]') === element,
  );
}

/**
 * Makes `value` what the browser puts back in a field's checkboxes, radios and options. React
 * writes the first `checked` there and no more, so after a reset the field was drawn as saved and
 * the form sent what there was before. Text needs none of this: React keeps its default in step.
 */
function setNativeDefault(element: Element | null, value: unknown) {
  const own = (Array.isArray(value) ? value : [value ?? '']).map(String);
  const isDefault = (key: string) => (typeof value === 'boolean' ? value : own.includes(key));
  for (const control of nativeControls(element)) {
    if ('options' in control) {
      for (const option of control.options) {
        option.defaultSelected = option.selected = isDefault(option.value);
      }
    } else if ('checked' in control && /checkbox|radio/.test(control.type)) {
      // Nothing chosen is a select's blank option, but no radio, not even one whose value is ''.
      control.defaultChecked = control.checked = value != null && isDefault(control.value);
    }
  }
}

/**
 * What a value is compared by: a list is a new one on each render, and nothing chosen isn't the
 * empty value a "None" option can have.
 */
export const asText = (value: unknown) =>
  Array.isArray(value) ? JSON.stringify(value) : String(value ?? '\0');

/** How long an action that runs on holds a reset back: time for a transition to be rendered (ms). */
const HELD_BACK_RESET_DELAY = 50;

/**
 * Calls `onReset` when the form a field is in is reset (its reset button, `form.reset()`, a form
 * action done), unless the app stops the reset. The browser only puts the native control back; a
 * field that keeps a value beside it has to follow. As in React's own `<input defaultValue>`,
 * a new default is shown until the next edit too, so `onReset` is called again for it: what a save
 * brings may come after the reset. `control` is the field's native control, or an element around
 * its controls.
 *
 * React Aria's fields answer a reset too, by setting the value they first had. `resetting` is
 * `true` while the reset is under way, for the field to leave that out: it comes before the app can
 * stop the reset, and a controlled value isn't the form's to change. `edited` is for a field to
 * call when the person changes it other than by typing in `control`, before it tells the app.
 */
export function useFormReset(
  control: RefObject<Element | null>,
  onReset: (element: Element | null) => void,
  value: unknown,
  defaultValue: unknown,
) {
  const held = asText(value);
  const initial = asText(defaultValue);
  const resetting = useRef(false);
  // A reset is only noted as it happens, and answered in the render that carries it: that one has
  // the default its app or action gave with it, before it or after.
  const [reset, setReset] = useState<object>();
  const due = useRef<object>(undefined);
  const again = useRef<ReturnType<typeof setTimeout>>(undefined);
  // The default a reset left in the field, until it's edited.
  const shown = useRef<string>(undefined);
  // An edit also ends a reset not answered yet: in a transition, that waits for the transition.
  const edited = useCallback(() => {
    clearTimeout(again.current);
    due.current = undefined;
    shown.current = undefined;
  }, []);
  // React resets the form before it attaches a ref again that it took off for a new one, as it does
  // on each render with a ref written in the JSX: the element is kept from the render before.
  const element = useRef<Element | null>(null);
  const drawn = useRef(value);
  useLayoutEffect(() => {
    element.current = control.current;
    drawn.current = value;
  });
  const settled = useRef(held);
  useLayoutEffect(() => {
    const isChanged = settled.current !== held;
    settled.current = held;
    if (due.current !== undefined && due.current === reset) {
      clearTimeout(again.current);
      due.current = undefined;
    } else if (isChanged) {
      // An edit, or the field's own change to the last default. A default that comes with that one
      // is made from it: following it would make the next, without end. A reset not answered yet
      // stays: the app may have asked for it as it heard of this very change.
      if (held !== shown.current) shown.current = undefined;
      return;
    } else if (shown.current === undefined || shown.current === initial) {
      return;
    }
    onReset(element.current);
    // After `onReset`, whose own change of the value may count as an edit to the field.
    shown.current = initial;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `onReset` is a new one on each render, and an answer to that would never end either.
  }, [held, initial, reset]);
  useEffect(() => {
    // Heard above the form, on its way down before anything on the form itself, and on its way up
    // once the app has had its say: React calls `onReset` at its root.
    const typedIn = element.current;
    const root = typedIn?.getRootNode();
    let missed: ReturnType<typeof setTimeout> | undefined;
    const isOwn = (event: Event) => event.target === nativeControls(element.current)[0]?.form;
    const settle = (event: Event) => {
      clearTimeout(missed);
      resetting.current = false;
      // One the app stops leaves the reset before it to be answered.
      if (event.defaultPrevented) return;
      clearTimeout(again.current);
      const asked = (due.current = {});
      setReset(asked);
      // In an action, that waits for its end, and a native input is reset at once: asked for again
      // out of it, unless it's been answered or the field edited since. Not before a transition
      // that brings the new default with the reset has been rendered: the field would go back to
      // the old one first, and tell the app.
      again.current = setTimeout(() => {
        if (due.current === asked) setReset(asked);
      }, HELD_BACK_RESET_DELAY);
    };
    const start = (event: Event) => {
      if (!isOwn(event)) return;
      resetting.current = true;
      // Until the reset is answered, the form is sent what the field draws.
      setNativeDefault(element.current, drawn.current);
      // The app can keep the event from coming up, and the form is reset all the same.
      missed = setTimeout(() => settle(event));
    };
    const finish = (event: Event) => {
      if (isOwn(event)) settle(event);
    };
    // A checkbox says so once its click is over and the app has heard of it, and may have asked for
    // a reset: its field has called `edited` before that.
    const type = ({ target }: Event) => {
      if (target === typedIn && !/checkbox|radio/.test((target as NativeControl).type)) edited();
    };
    root?.addEventListener('reset', start, true);
    root?.addEventListener('reset', finish);
    typedIn?.addEventListener('input', type);
    return () => {
      clearTimeout(missed);
      clearTimeout(again.current);
      resetting.current = false;
      root?.removeEventListener('reset', start, true);
      root?.removeEventListener('reset', finish);
      typedIn?.removeEventListener('input', type);
    };
  }, [edited]);
  return { resetting, edited };
}

/**
 * The value of a field that React Aria runs, controlled or not, as `useControlledState` gives it.
 * Uncontrolled, it goes back to its default with its form as React's own inputs do
 * ({@link useFormReset}): to the default there is now, which a save has often just brought, where
 * React Aria goes back to the one of the first render. A controlled value is left to React Aria and
 * the app; the form is sent the one the app holds after that.
 */
export function useFormValue<T, C = T>(
  control: RefObject<Element | null>,
  controlledValue: T | undefined,
  defaultValue: T,
  onChange: ((value: C) => void) | undefined,
): [value: T, setValue: (value: T) => void] {
  const isControlled = controlledValue !== undefined;
  const [value, setValue] = useControlledState<T, C>(
    controlledValue as Exclude<T, undefined>,
    defaultValue as Exclude<T, undefined>,
    onChange,
  );
  const { resetting, edited } = useFormReset(
    control,
    (element) => {
      if (isControlled) return;
      setNativeDefault(element, defaultValue);
      // The same choices in another list are no change to tell the app of.
      setValue((current: T) => (asText(current) === asText(defaultValue) ? current : defaultValue));
    },
    value,
    defaultValue,
  );
  // What the app answers a reset with is rendered before the browser resets the controls (a press
  // on a reset button) or after it (a script, a form action): they go back to that either way.
  const held = useRef(asText(value));
  useLayoutEffect(() => {
    if (held.current === asText(value)) return;
    held.current = asText(value);
    if (isControlled) setNativeDefault(control.current, value);
  });
  return [
    value,
    (next) => {
      if (!isControlled) {
        if (resetting.current) return;
        edited();
      }
      setValue(next);
    },
  ];
}
