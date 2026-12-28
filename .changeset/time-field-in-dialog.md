---
'@windmorph/react': patch
---

Fixed: a `TimeField` in your own `PickerDialog` holds its Save while it shows a text it refuses, with the field focused, as a `DateField` does. The dialog closed and saved no time. A `TimeField` made read-only with a refused text no longer reads it again as the focus passes through.
