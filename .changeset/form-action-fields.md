---
'@windmorph/react': patch
---

Fixed: after a `<form action>`, a `TextField`, `Checkbox`, `Switch`, `RadioGroup`, `Select`, `Autocomplete`, `Slider` or `List` item with a control shows and sends its `defaultValue` or `defaultChecked` as the action left it, as an `<input>` does, also when it comes a moment after the action; the text from before the edit came back, and a box or option the action had saved was drawn as chosen while the next save sent the one before.
