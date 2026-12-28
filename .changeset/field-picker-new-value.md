---
'@windmorph/react': patch
---

Fixed: a value the app gives a `DateField` or `TimeField` while its calendar or time dialog is open takes the place of what is being picked there. OK saved the earlier choice over it. An app's late answer to a date or time typed before leaves what is picked since, and the docked calendar turns to the month of a new date.
