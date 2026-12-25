---
'@windmorph/react': patch
---

Fixed: `TimeField` reads a time as Canadian French ("15 h 30") and Bulgarian on a 12-hour clock ("9:05 ч. am") write it, so a time it wrote itself can be corrected; it refused them.
