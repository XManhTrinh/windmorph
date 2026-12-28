import type { KeyboardEvent } from 'react';

/** Whether a key is pressed with Alt, Control or Command: the browser's or the page's shortcut. */
export function hasModifier(event: KeyboardEvent) {
  return event.altKey || event.ctrlKey || event.metaKey;
}
