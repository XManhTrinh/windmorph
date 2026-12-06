---
'@windmorph/react': patch
---

Fixed: a control whose touch target reaches past a basic dialog's content (a 40px icon button at its edge) no longer scrolls the dialog sideways, and its whole target takes a press; the content now holds the dialog's 24px side padding itself, so a height set on `DialogContent` no longer includes its top and bottom padding, while a width still sets the text's, and side padding an app sets with padding classes in the content's `className` or `classNames.panel` (`px-4`, `p-0`) lays out as before; side padding from an inline `style` or the app's own CSS now sets the text's inset directly, where it used to add to the 24px (add 24px to keep the old inset). The scrolling content's focus ring is drawn inside it. A menu embedded in a sheet or shown in place no longer scrolls sideways at its dividers.
