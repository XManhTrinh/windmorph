---
'@windmorph/react': patch
---

Added: `PopupContainer` in `@windmorph/react/primitives` draws the menus, lists, docked pickers and tooltips opened from inside it into an element of yours, for something in the browser's top layer, such as a small video over the page: drawn in the page, they would be under it. A dialog or a modal sheet opened from inside still goes over the page. An `Overlay` of your own that is one says so with `modal`.
