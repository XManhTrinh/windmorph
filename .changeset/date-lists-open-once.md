---
'@windmorph/react': patch
---

Fixed: an open month or year list of the date pickers and `DateField` stays where the person is when the app renders again, instead of scrolling back and taking focus to the selected one, and a year list without the date's year opens on the nearest year that can be picked, where focus was lost.
