---
'@windmorph/react': patch
---

Fixed: after a `<form action>`, a `TextField`, `Checkbox`, `Switch` or list item with a checkbox or switch shows and sends its `defaultValue` or `defaultChecked` as the action left it, as an `<input>` does, also when it comes a moment after the action; the text from before the edit came back, and a box the action had saved as ticked was drawn ticked but sent as unticked by the next save.
