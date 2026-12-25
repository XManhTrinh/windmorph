---
'@windmorph/react': patch
---

Fixed: A `ref` or `inputRef` that is a new function on each render, as one written in the JSX, no longer makes a component start over. Dialogs, sheets, picker dialogs and persistent rich tooltips took focus back, or took Escape from a menu opened from them, and `Dialog` called `onOpened` again; `SearchBar` sent the caret to the end at each letter; a hidden `TopAppBar` or `NavigationBar` came back; `PullToRefresh` dropped the pull; a pending `Button` announced itself again; and a press in a `ButtonGroup` lost its motion.
