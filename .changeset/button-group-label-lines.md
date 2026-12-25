---
'@windmorph/react': patch
---

Fixed: Pressing a button in a `ButtonGroup` never wraps its neighbours' labels: a long label could jump to a second line and back as the neighbour was squeezed (since 0.2.34). In a `connected` group whose label does wrap, at 200% text for example, every button grows with it, icon buttons too, where the others stayed shorter. In a connected group taller than its buttons they keep their height, in the middle, and buttons with `h-full` fill it, as before.
