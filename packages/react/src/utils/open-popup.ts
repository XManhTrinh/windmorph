/**
 * Whether the element is a control whose popup is open (WAI-ARIA: an expanded combobox, or a
 * button with `aria-haspopup`), as it reads while its own key handler is closing the popup:
 * React commits the change after the event. A disclosure (`aria-expanded` alone) has none.
 */
export function hasOpenPopup(element: Element) {
  if (element.getAttribute('aria-expanded') !== 'true') return false;
  const popup = element.getAttribute('aria-haspopup');
  return element.getAttribute('role') === 'combobox' || (popup !== null && popup !== 'false');
}
