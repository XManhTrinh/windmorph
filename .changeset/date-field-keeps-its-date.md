---
'@windmorph/react': patch
---

Fixed: `DateField` keeps a date outside `min` and `max`, or one `isDateUnavailable` turns away, when the person only moves through the field or it's read-only; leaving it used to call `onChange` with `null`.
