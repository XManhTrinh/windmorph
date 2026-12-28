---
'@windmorph/react': patch
---

Fixed: arrow keys skip what a responsive class hides, in `NavigationBar`, `NavigationRail`, `ChipSet`, `List` links, `FabMenu`, and out of a `Carousel` or a `SearchBar`. They stopped before it. A modal `NavigationRail` also opens with focus on its first control that shows.
