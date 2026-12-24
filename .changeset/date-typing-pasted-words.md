---
'@windmorph/react': patch
---

Fixed: a date with a month's name ("Mar 5, 2026") pasted in `DateField`, `DatePicker` or `DateRangePicker` stays as pasted and shows the format error, where its numbers were stored as another date (20 May 2026).
