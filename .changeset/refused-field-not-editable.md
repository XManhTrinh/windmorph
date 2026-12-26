---
'@windmorph/react': patch
---

Fixed: a `DateField` or `TimeField` that is disabled or made read-only while it shows a text it refuses no longer holds its `PickerDialog` open for good or leaves `onInvalidChange` at `true`. It keeps the text without the error, and is refused again once it can be edited. One disabled while it has the focus keeps its text, where it could be emptied.
