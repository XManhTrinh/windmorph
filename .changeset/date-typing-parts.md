---
'@windmorph/react': patch
---

Fixed: correcting the day, month or year of a typed date in `DateField`, `DatePicker` and `DateRangePicker` leaves the other parts as they are: with the day deleted, "12/31/2030" reads "12//2030" and asks for a date, where the year's digits moved into the day and another date (12/20/2030) was stored.
