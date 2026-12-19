---
'@windmorph/react': patch
---
Added: `dateOrder` (`"day-month-year"`, `"month-day-year"` or `"year-month-day"`) sets the order a typed date is written and read in, apart from the locale, on `DateField`, `DatePicker` and `DateRangePicker` (their typed mode), and for the whole app on `LocaleProvider`. The hint, the placeholder, the typed text and what a form submits follow it, with the locale's separators, while the calendar keeps naming its months and weekdays in the locale's language: someone reading a day-first language who writes dates month first can have both. A field's own `dateOrder` wins; left out, the locale's order stays. `DateOrder` is exported.
