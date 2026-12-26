---
'@windmorph/react': patch
---

Fixed: another date the app gives `DatePicker`, or `DateField` while its full-screen calendar is open, turns the calendar to that date's month, and another range turns `DateRangePicker` to the month it starts in. The calendar stayed on the month before. A month browsed to stays through the same date again. Coming back from the text input mode, the calendar shows the month of the date there is, such as one just typed.
