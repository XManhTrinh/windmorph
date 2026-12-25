---
'@windmorph/react': patch
---

Fixed: after a `<form action>`, or a save after which the app resets the form itself, a `TextField`, `Checkbox`, `Switch`, `RadioGroup`, `Select`, `Autocomplete`, `Slider` or `List` item with a control shows and sends its `defaultValue` or `defaultChecked` as the save left it, as an `<input>` does, also when it comes a moment later; the text from before the edit came back, and a box or option that had been saved was drawn as chosen while the next save sent the one before.
