---
'@windmorph/react': patch
---

Fixed: `List` types `escapeKeyBehavior`, so `<List escapeKeyBehavior="none">` compiles and a list with `selectionMode` inside a `Dialog` can leave Escape to the dialog instead of unchecking every row first. `Autocomplete` types the input's own attributes (`maxLength`, `minLength`, `pattern`, `inputMode`, `autoCorrect`, `enterKeyHint`), as `TextField` does. Both already worked at run time; only the types were missing.
