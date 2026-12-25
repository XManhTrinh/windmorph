---
'@windmorph/react': patch
---

Fixed: Removing a chosen option's chip in an `Autocomplete` from the keyboard keeps focus in the field: it moves to the next chip, or to the input once none is left, as in a `ChipSet`. It used to drop to the page (WCAG 2.2, 2.4.3). A `ChipSet` keeps it too when its `ref` is a function written in the JSX, a new one on each render.
