---
'@windmorph/react': patch
---

Fixed: Scrolling a `TopAppBar` or a `SearchAppBar` off the screen after pressing one of its buttons no longer drops focus to the page. The hidden bar is skipped by Tab and screen readers once focus leaves it, as a `NavigationBar` is.
