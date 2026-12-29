---
'@windmorph/react': patch
---

Added: `SearchBar` takes `density`, `0` to `-3`: each step takes 4px off the collapsed bar (56px at 0, 44px at -3), and the open view's field stays 56px. Left out, the bar is 56px whatever the density around it, as before.
