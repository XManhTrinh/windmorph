---
'@windmorph/react': patch
---

Fixed: a year-first date copied with its time ("2026-03-05T10:30") and pasted in `DateField`, `DatePicker` or `DateRangePicker` is read, without the time, in every language. In a day- or month-first field it was refused or stored as another date.
