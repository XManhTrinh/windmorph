---
'@windmorph/react': patch
---

Fixed: a mouse pressed on a `Carousel`, a `BottomSheet`'s handle or a `PullToRefresh` area and let go outside it no longer drags as it comes back with no button held. The carousel scrolled, the sheet moved, and the pull's indicator came out and stayed. A modal `SideSheet` no longer swipes that way with a pen.
