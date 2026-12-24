---
'@windmorph/react': patch
---

Fixed: An app's own height on an M, L or XL `Button` (`h-12`, `size-12`) wins again. Since 0.2.34 the size's minimum height kept the button at 56, 96 or 136px. `truncate` on a button's label, and `whitespace-nowrap` on the button, keep the label on one line again too.
