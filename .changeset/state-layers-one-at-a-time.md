---
'@windmorph/react': patch
---

Fixed: only one state layer is painted at a time, as Material 3 says. A pressed element no longer shows its hover layer under the ripple's pressed layer (about 17%, now 10%), and an open, hovered submenu trigger or chip no longer adds its open layer to the hover layer (about 18%, now 10%): the stronger layer replaces the weaker one. Text on a pressed filled button, a pressed tonal button and a menu item's second line keeps its contrast.
