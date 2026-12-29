---
'@windmorph/react': patch
---

Added: `SearchBar` takes `density`, `0` to `-3`: each step takes 4px off the collapsed bar (56px at 0, 44px at -3), and the open view's field stays 56px. Left out, it now follows the density of the nearest `ThemeProvider` or `ThemeScope`, as `SearchField` and the other fields do; `density={0}` keeps it 56px. In a `SearchAppBar` it stays 56px unless it has a `density` of its own.
