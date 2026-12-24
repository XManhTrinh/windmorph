---
'@windmorph/react': patch
---

Fixed: after a `<form action>`, a `TextField` with a `defaultValue` shows the text the action saved, as an `<input>` does, also when it comes a moment after the action; the text from before the edit came back, and saving again sent it.
