---
'@windmorph/react': patch
---

Fixed: Escape in a field inside a persistent rich tooltip goes to the field first: it clears a `SearchField` or closes an `Autocomplete`'s list. It closed the tooltip at once. The next Escape closes the tooltip, and focus goes back to its trigger.
