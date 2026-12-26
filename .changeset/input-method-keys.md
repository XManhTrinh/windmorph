---
'@windmorph/react': patch
---

Fixed: Enter and the arrow keys that pick a word in an input method stay its own in `SearchBar`, `SearchField`, `Autocomplete`, a searchable `Select`, `DateField`, `DatePicker` and `TimeField`, in Safari too. They moved focus into the results, picked an option or submitted the text.
