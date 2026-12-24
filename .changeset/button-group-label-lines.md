---
'@windmorph/react': patch
---

Fixed: Pressing a button in a `ButtonGroup` never wraps its neighbours' labels: a long label could jump to a second line and back as the neighbour was squeezed (since 0.2.34). In a `connected` group whose label does wrap, at 200% text for example, every button grows with it, where the others stayed shorter.
