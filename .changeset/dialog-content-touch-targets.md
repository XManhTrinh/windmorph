---
'@windmorph/react': patch
---

Fixed: a control whose touch target reaches past a basic dialog's content (a 40px icon button at its edge) no longer scrolls the dialog sideways, and its whole target takes a press; the content now holds the dialog's 24px side padding itself, so a height set on `DialogContent` no longer includes its top and bottom padding, while a width still sets the text's. A menu embedded in a sheet or shown in place no longer scrolls sideways at its dividers.
