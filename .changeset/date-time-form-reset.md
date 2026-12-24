---
'@windmorph/react': patch
---

Fixed: resetting a form takes a `DateField` or `TimeField` with a `defaultValue` back to that date or time (the new one, when a form action brings it) and clears a refused text and its error, calling `onChange` (and `onInvalidChange`); only the text went back, and the value and the calendar kept the changed date. A controlled one keeps its `value` and shows it, also when React resets a form after its action, and a reset the app cancels in `onReset` changes nothing; the text went back to the first one while the app still held the new date.
