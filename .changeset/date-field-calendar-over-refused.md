---
'@windmorph/react': patch
---

Fixed: confirming a `DateField`'s calendar always replaces a typed text the field refused, and clears its error. When the app had kept its date, confirming that same date left the refused text and its error in place, and `onInvalidChange` never said the field was valid again.
