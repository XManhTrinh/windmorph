---
'@windmorph/react': patch
---

Fixed: a date typed or pasted in `DateField`, `DatePicker` or `DateRangePicker` that doesn't fit the field's format stays as written and shows the format error, where part of its digits were dropped and another date was stored: 27/11/1991 typed in a year-first field was 19 November 2027, and a date pasted over the day or the year of another one changed only that.
