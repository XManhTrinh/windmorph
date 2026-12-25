---
'@windmorph/react': patch
---

Fixed: `TopAppBar`, `SearchAppBar`, `NavigationBar`, `useToolbarScrollExpansion` and `useToolbarScrollExit` follow a `scrollRef` whose element mounts later, such as a list that waits for its data, or is replaced by another. They kept the first element they saw, or the window, so the bar no longer moved with the scroll, and a toolbar hidden as its list was replaced stayed hidden.
