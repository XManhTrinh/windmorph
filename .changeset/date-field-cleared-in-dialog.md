---
'@windmorph/react': patch
---

Fixed: a `DateField` cleared inside your own `PickerDialog` is saved as `null` by the first Save, also while the field keeps its focus. That Save was held, with a format error under the empty field.
