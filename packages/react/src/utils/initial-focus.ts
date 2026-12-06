/** The element a surface is giving its initial focus, while that `focus()` call runs. */
let initial: Element | null = null;

/**
 * Focuses `el` as a surface's initial focus (a dialog's or a sheet's first icon button), with
 * its tooltip kept closed: the person didn't move there, and the label would take the first
 * Escape, which should close the surface. The focus ring still shows; the next Tab onto the
 * button shows the tooltip.
 */
export function focusInitially(el: HTMLElement) {
  initial = el;
  try {
    el.focus();
  } finally {
    initial = null;
  }
}

/** Whether `target` is receiving a surface's initial focus ({@link focusInitially}). */
export function isInitialFocus(target: EventTarget | null): boolean {
  return target !== null && target === initial;
}
