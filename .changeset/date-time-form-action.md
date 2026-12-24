---
'@windmorph/react': patch
---

Fixed: after a `<form action>`, a `DateField` or `TimeField` with a `defaultValue` shows the one the action saved, as an `<input>` does, also when it comes a moment after the action; the date or time from before the edit came back, and saving again sent it.
