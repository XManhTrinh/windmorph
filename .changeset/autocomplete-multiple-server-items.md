---
'@windmorph/react': patch
---

Fixed: Autocomplete, with `selectionMode="multiple"` and options loaded from a server (`items`), a chosen option keeps its chip, with the text it last had, when the next `items` no longer hold it, and Backspace in an empty field removes the last chosen option, shown or not. A chip also shows its option's `leadingIcon` in the input chip's avatar slot.
