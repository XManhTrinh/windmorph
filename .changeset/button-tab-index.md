---
'@windmorph/react': patch
---

Fixed: buttons keep the `tabIndex` they are given. A `Button`, `IconButton`, `Fab` or pressable `Card` was always drawn with `tabindex="0"`, so one that a list's arrow keys reach (a row's More button, with its `MenuTrigger`) couldn't be left out of the Tab order. A link's element in `render` keeps its own too.
