---
'@windmorph/react': patch
---

Fixed: A dialog or sheet opened from the keyboard no longer shows its first icon button's tooltip as it takes focus, so the first Escape closes the surface; the button keeps its focus ring, and tabbing back to it shows the tooltip. A side sheet whose focused control leaves (a contextual bar's close, or an action that ends selection mode) moves focus to its first control the same way, where a standard side sheet dropped it to the page.
