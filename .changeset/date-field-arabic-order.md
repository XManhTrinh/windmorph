---
'@windmorph/react': patch
---

Fixed: a date in `DateField` and the pickers' typed mode reads "05/03/2030" in Arabic locales once it's entered; its parts were drawn in the wrong order ("052030/03/"), and the text a form sends held invisible direction marks.
