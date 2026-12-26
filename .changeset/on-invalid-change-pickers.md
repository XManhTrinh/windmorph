---
'@windmorph/react': patch
---

Added: `TimeField`, `TimePicker`, `DatePicker` and `DateRangePicker` take `onInvalidChange(invalid, reason)`, as `DateField` does: `true` with the reason when a typed text is refused, and `false` with `null` when it is valid again or leaves the page, so an optional time or a typed date beside your own Save button can hold a form back. `TimeInvalidReason` (`'format'` or `'outOfRange'`) is exported. A range is refused while either of its fields is, with the start's reason, or else the end's. A field emptied in `DatePicker` or `DateRangePicker` while the picker keeps its date now shows the format error and counts as refused, where it stayed empty with no error. An hour or minute typed in `TimePicker` that isn't one, such as 25, now stays in sight, marked invalid, when the focus leaves the picker, where it gave way to the time from before.
