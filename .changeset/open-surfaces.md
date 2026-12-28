---
'@windmorph/react': patch
---

Added: `useModalOpen` and `useOpenPopupBoxes` in `@windmorph/react/primitives`, for something of your own that floats over the page, such as a small video in the browser's top layer. The first says whether a modal is open: a dialog, a modal sheet or a native `<dialog>`. The second gives the box of each open menu, list of options and other popup, and follows them as they move. Give both a ref to your element: a dialog that holds it isn't over it, and what is drawn inside it isn't counted. `useOpenSurface` counts an overlay of your own among them.
