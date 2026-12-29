---
'@windmorph/react': patch
---

Fixed: in a `SearchField` under 56px tall, the trailing button is as far from the end as from the top (6, 4 and 2px at density -1, -2 and -3; it stayed 8px in), and so is a button in the leading slot. An avatar in the trailing slot follows too; a plain leading icon stays 16px in.
