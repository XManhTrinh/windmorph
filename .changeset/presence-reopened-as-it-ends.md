---
'@windmorph/react': patch
---

Fixed: a dialog, sheet, menu, tooltip or anything else built on `usePresence` that opens again just as its closing animation ends stays open. When a React transition opened it, such as a list the server answers with, it could stay shut for good with `open` still true.
