---
'@windmorph/react': patch
---

Fixed: when a page turns from left to right to right to left (or back) while it's open, the items of a `Carousel`, the open view of a `SearchBar` and every open dialog, sheet, menu and tooltip turn with it. A hero carousel's second item was out of sight until the next scroll.
