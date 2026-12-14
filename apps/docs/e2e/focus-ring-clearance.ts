import type { Locator } from '@playwright/test';

/**
 * How far a focused control's ring reaches past the control, and the room between the control
 * and the start of its own label's text, in CSS pixels, whichever side the label is on. The
 * ring clears the label when `room >= ring`.
 */
export function ringAndLabelRoom(control: Locator) {
  return control.evaluate((element) => {
    const style = getComputedStyle(element);
    const ring = Number.parseFloat(style.outlineWidth) + Number.parseFloat(style.outlineOffset);
    const label = element.closest('label')!;
    const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
    let text: Text | null = null;
    while (walker.nextNode()) {
      if (walker.currentNode.textContent?.trim()) {
        text = walker.currentNode as Text;
        break;
      }
    }
    const range = document.createRange();
    range.selectNodeContents(text!);
    const words = range.getBoundingClientRect();
    const box = element.getBoundingClientRect();
    // The label after the control (left to right) or before it (the other direction, or the
    // control placed at the end).
    const room = words.left >= box.right - 0.5 ? words.left - box.right : box.left - words.right;
    return { ring, room };
  });
}
