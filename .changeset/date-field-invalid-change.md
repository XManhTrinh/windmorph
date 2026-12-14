---
'@windmorph/react': patch
---

Added: `DateField` takes `onInvalidChange(invalid, reason)`, called when the typed text is refused (`true` with `'format'`, `'outOfRange'` or `'unavailable'`) and when it is valid again (`false` with `null`), also for a field that held no date, where `onChange` isn't called. An optional date with `min` set can now hold a form back while the field shows "Date out of range". `DateInvalidReason` is exported. `onChange(null)` is unchanged: a cleared field, or a refused date that replaces one the field held.
