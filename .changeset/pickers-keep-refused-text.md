---
'@windmorph/react': patch
---

Changed: a field emptied in `DatePicker` or `DateRangePicker` while the picker keeps its date shows the format error and counts as refused, where it stayed empty with no error. An hour or minute typed in `TimePicker` that isn't one, such as 25, stays in sight, marked invalid, when the focus leaves the picker, where it gave way to the time from before.
