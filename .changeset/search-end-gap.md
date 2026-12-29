---
'@windmorph/react': patch
---

Fixed: in a dense `SearchField`, the trailing button is as far from the end as from the top (6, 4 and 2px at density -1, -2 and -3; it stayed 8px in), and so is a button in the leading slot. An avatar in the trailing slot follows too; a plain `svg` icon on its own stays 16px in. At -3 its input takes presses over 48px. A height of your own (`h-*`) leaves the buttons where they were.
