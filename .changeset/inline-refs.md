---
'@windmorph/react': patch
---

Fixed: A `ref` or `inputRef` that is a new function on each render, as one written in the JSX, no longer makes a component start over. `Dialog` called `onOpened` again, and dialogs and sheets could move focus back to their first control; `SearchBar` sent the caret to the end at each letter; a hidden `TopAppBar` or `NavigationBar` came back; `PullToRefresh` dropped the pull; a pending `Button` announced itself again; and a press in a `ButtonGroup` lost its motion.
