---
'@windmorph/react': patch
---

Fixed: `DateField`, `DatePicker` and `DateRangePicker` in Kyrgyz write a date as year, month and day, as they read it. The day was shown before the month, and a date typed so was stored with the two swapped, or refused.
