---
'@windmorph/react': patch
---

Fixed: a `DateField` that refuses a typed date now tells the app. A date before `min`, after `max`, turned away by `isDateUnavailable`, or text that isn't a date, shows its error as before and now calls `onChange(null)`, as a cleared field does, so the app (and a form) no longer keeps the earlier date while the screen shows another. The typed text and its error stay for the person to correct.
