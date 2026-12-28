import { useState } from 'react';

/**
 * Turns the calendar (`turn`) to the date there is as the text input mode gives way to it, typed
 * there or not, as Compose's display mode does. A typed date the app answers late (after a save, in
 * a transition) turns it once it's there, unless the person has gone to another day since; one the
 * app refuses never does. Call `typed` with each value typed, as text, and `ended` as the mode ends.
 */
export function useTurnToTyped(value: string, focusedDate: string, turn: () => void) {
  const [lastTyped, setLastTyped] = useState<string | null>(null);
  // Read in the next render, since leaving the field may have just saved its date.
  const [isEnding, setEnding] = useState(false);
  // `from`: the day the calendar is on meanwhile, known the render after it turned.
  const [awaited, setAwaited] = useState<{ value: string; from: string | null } | null>(null);
  if (isEnding) {
    setEnding(false);
    setLastTyped(null);
    const last = lastTyped ?? awaited?.value ?? value;
    setAwaited(last === value ? null : { value: last, from: null });
    turn();
  } else if (awaited?.from === null) {
    setAwaited({ ...awaited, from: focusedDate });
  } else if (awaited && awaited.from !== focusedDate) {
    setAwaited(null);
  } else if (awaited?.value === value) {
    setAwaited(null);
    turn();
  }
  return { typed: setLastTyped, ended: () => setEnding(true) };
}
