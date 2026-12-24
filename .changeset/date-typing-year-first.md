---
'@windmorph/react': patch
---

Fixed: a year-first date ("2012-05-17", also with slashes or full stops, or as eight digits alone) pasted or typed in `DateField`, `DatePicker` or `DateRangePicker` is read as that in every locale; in day-first ones the years 2001 to 2012 were taken for a day and a month and stored as another date. A typed year before 1000 now shows the format error.
