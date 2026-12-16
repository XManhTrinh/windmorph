---
'@windmorph/react': patch
---

Fixed: `TimeField` tells the app `null` for typed text it refuses (not a time, before `min`, after `max`) when it held a time, as `DateField` does: the field shows its error and holds no time, so a form never sends the earlier one. The text and its error stay for the person to correct, and an app that keeps its time after the refusal still empties the field on a later reset to `null`.
