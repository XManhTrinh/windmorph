---
'@windmorph/react': patch
---

Fixed: `DateField`, `DatePicker` and `DateRangePicker` show the Gregorian calendar in every locale, in its own words and digits, as their typed dates already did, and take a `value`, `min` and `max` of any calendar, giving `onChange` Gregorian dates. In Thai, Persian and other locales with a calendar of their own, the range picker drew no months, the year list had no selected year, and Enter on a day of the docked calendar gave a date hundreds of years off.
