---
'@windmorph/react': patch
---

Fixed: after a form's reset, a controlled `Checkbox`, `Switch`, `RadioGroup` or `List` item with a control sends the value it shows, also when the app keeps its own in `onChange`; a Reset button left it sending the first one. A controlled `Autocomplete` shows and sends the text of the choice the app keeps, not that of the first.
