---
'@windmorph/react': patch
---

Fixed: `Select` now honours `autoFocus`: its button takes focus on mount without opening the list, in every `presentation` and with `searchable`, and inside a `Dialog` it takes the dialog's first focus, as `TextField` does.
