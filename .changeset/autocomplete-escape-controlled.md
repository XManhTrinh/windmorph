---
'@windmorph/react': patch
---

Fixed: Autocomplete, with `selectionMode="multiple"` and both `inputValue` and `value` controlled, Escape now closes the list. It reopened at once, so `aria-expanded` stayed true and the chips and clear button stayed hidden from screen readers. The text and the chosen options are left as they were.
