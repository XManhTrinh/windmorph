---
'@windmorph/react': patch
---

Fixed: after a `<form action>`, or a save after which the app resets the form itself, a `DateField` or `TimeField` with a `defaultValue` shows the one that was saved, as an `<input>` does, also when it comes a moment later; the date or time from before the edit came back, and saving again sent it.
