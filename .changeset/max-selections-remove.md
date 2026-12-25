---
'@windmorph/react': patch
---

Fixed: With more options chosen than `maxSelections` allows (saved before the limit was lowered), `Select` and `Autocomplete` let them be removed one at a time. A chip's Remove, Backspace and a press on a chosen option did nothing until the selection was back within the limit.
