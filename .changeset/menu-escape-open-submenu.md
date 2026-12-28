---
'@windmorph/react': patch
---

Fixed: Escape closes a `Menu` while a submenu the pointer opened is beside it. Focus stays on the item then, and the key did nothing.
