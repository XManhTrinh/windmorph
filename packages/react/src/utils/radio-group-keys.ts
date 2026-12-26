import type { FocusEvent, KeyboardEvent, PointerEvent } from 'react';
import { isRtl, moveFor, target, TEXT_ENTRY } from './composite-keys';
import { tabbables } from './focus';
import { hasModifier } from './has-modifier';

/** A group's radios that can be checked, in order. */
function radios(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>('[role="radio"]')].filter(
    (radio) =>
      !radio.matches(':disabled, [aria-disabled="true"]') &&
      !radio.closest('[hidden], [inert]') &&
      (!('checkVisibility' in radio) || radio.checkVisibility()),
  );
}

/**
 * The WAI-ARIA APG radio group keys, for a single-selection group of toggle buttons with
 * `role="radio"`: every arrow key moves to the next or previous radio and checks it,
 * wrapping at the ends (left and right follow the laid-out direction), and Home and End
 * check the first and last. The radio is checked with a click, as a native radio's arrow
 * keys do, so its press handlers run. Other controls in the group (a button group's overflow
 * button) stay on the arrow keys' path without being checked, as in the APG toolbar that
 * holds a radio group. Returns whether the key was handled.
 */
export function radioGroupKeyDown(event: KeyboardEvent<HTMLElement>) {
  const root = event.currentTarget;
  const from = event.target as HTMLElement;
  if (hasModifier(event) || from.matches(TEXT_ENTRY)) return false;
  const move = moveFor(event.key, 'both', isRtl(root));
  if (move === null) return false;
  const choices = radios(root);
  const items = [...new Set([...tabbables(root), ...choices])].sort((a, b) =>
    a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
  );
  const current = items.findIndex((item) => item === from || item.contains(from));
  if (current < 0) return false;
  event.preventDefault();
  event.stopPropagation();
  const next = target(items, current, move);
  if (!next || next === items[current]) return true;
  next.focus();
  if (choices.includes(next) && next.getAttribute('aria-checked') !== 'true') next.click();
  return true;
}

/** Groups a pointer is pressing in: focus there comes from the press, not from Tab. */
const pressed = new WeakSet<HTMLElement>();

const PRESS_ENDS = ['pointerup', 'pointercancel'] as const;

/**
 * For a radio group's `onPointerDownCapture`: marks the group as pressed until the pointer
 * lifts, so `focusCheckedRadio` leaves the focus the press gives where it lands.
 */
export function notePointerDown(event: PointerEvent<HTMLElement>) {
  const root = event.currentTarget;
  const page = root.ownerDocument;
  pressed.add(root);
  const release = () => {
    // Both listeners go with the first to fire: `once` took out only that one, so every
    // press left the other on the document, holding the group.
    for (const type of PRESS_ENDS) page.removeEventListener(type, release, true);
    // After the press's own focus and click handlers.
    setTimeout(() => pressed.delete(root));
  };
  for (const type of PRESS_ENDS) page.addEventListener(type, release, true);
}

/**
 * Tab into a radio group lands on its checked radio (WAI-ARIA APG), for the group's
 * `onFocus`: when keyboard focus arrives from outside on another radio, it moves to the
 * checked one. A pointer press keeps focus on the radio it lands on (the group's
 * `onPointerDownCapture` calls `notePointerDown`): moving it would select one radio while
 * focusing another, and scroll the page to the checked one (2026-10-15).
 * Focus in a dialog or menu opened from the group reaches this handler too, through React's
 * tree, though it is not in the group: it is left alone, or Tab inside such a dialog was
 * pulled back to the group's checked radio (2026-11-14).
 * Returns whether the group has a checked radio (so the caller's own focus restoring
 * applies only when it hasn't); `false` too for focus that isn't in the group, which a caller
 * with focus restoring of its own must leave alone as well.
 */
export function focusCheckedRadio(event: FocusEvent<HTMLElement>): boolean {
  const root = event.currentTarget;
  if (!root.contains(event.target)) return false;
  const from = event.relatedTarget as Node | null;
  if (from && root.contains(from)) return false;
  // A soft-disabled one is still the group's place in the Tab order, though no arrow key checks it.
  const checked = [...radios(root), ...tabbables(root)].find((radio) =>
    radio.matches('[role="radio"][aria-checked="true"]'),
  );
  if (!checked) return false;
  if (pressed.has(root)) return true;
  if (checked !== event.target && (event.target as Element).matches('[role="radio"]'))
    checked.focus();
  return true;
}
