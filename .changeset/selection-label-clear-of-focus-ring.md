---
'@windmorph/react': patch
---

Fixed: the keyboard focus ring of a `Radio` or `Checkbox` no longer covers the start of its own label. The ring (3px at a 2px offset) ends 5px past the 40px control, and the label began right at the control's edge; it now has an 8px gap on the control's side, as it already had on the far side, in either direction and with the control at either end. The label moves 8px from the control.
