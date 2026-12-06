---
'@windmorph/react': patch
---

Fixed: A dialog or sheet opened from the keyboard no longer shows its first icon button's tooltip as it takes focus, so the first Escape closes the surface; the button keeps its focus ring, and tabbing back to it shows the tooltip. A dialog or sheet whose focused control leaves (a side sheet's contextual close, an action that ends selection mode, a step's button replaced, a row's menu whose Remove removes its own trigger) moves focus to its first control the same way (a dialog's least destructive action when its actions come first), where a standard sheet dropped it to the page.
