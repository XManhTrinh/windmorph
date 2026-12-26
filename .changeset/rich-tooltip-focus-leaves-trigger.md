---
'@windmorph/react': patch
---

Fixed: a persistent rich tooltip closes when focus leaves its trigger for another control, such as with Shift+Tab. In a dialog it stayed open, and Escape then closed neither it nor the dialog. Escape from another control in the dialog closes an open tooltip first.
