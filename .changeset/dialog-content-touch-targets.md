---
'@windmorph/react': patch
---

Fixed: a control whose touch target reaches past a basic dialog's content (a 40px icon button at its edge) no longer scrolls the dialog sideways, and its whole touch target takes a press. The content now holds the dialog's 24px side padding itself, so its scrollbar and focus ring sit at the dialog's sides; a width set on `DialogContent` still sets the text's width, while a height set on it no longer includes its 32px of top and bottom padding. A menu embedded in a sheet or shown in place no longer scrolls sideways at its dividers either.
