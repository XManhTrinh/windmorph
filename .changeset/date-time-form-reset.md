---
'@windmorph/react': patch
---

Fixed: resetting a form takes its `DateField` and `TimeField` back to their default date and time and clears a refused text and its error, calling `onChange` (and `onInvalidChange`); only the text went back, and the value and the calendar kept the changed date.
