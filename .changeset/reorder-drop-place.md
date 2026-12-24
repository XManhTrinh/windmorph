---
'@windmorph/react': patch
---

Fixed: a reordered `List` row (and any list built on `useReorder`) lands where the pointer let go. After a quick last move it landed one place or more short, where it was last drawn, and a very quick drag moved nothing.
