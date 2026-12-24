---
'@windmorph/react': patch
---

Fixed: An `Autocomplete` with `selectionMode="multiple"` shows the chip of a chosen option as soon as its `items` hold it. When they loaded after `value`, or the `filter` left the option out, the field looked empty until the list was opened (since 0.2.24).
