---
'@windmorph/react': patch
---

Fixed: a dialog, sheet or menu inside another one can be open together with it from the start, such as on a page that restores both from its address. The inner one was under the outer one and could not be used, and Back closed the outer one first.
