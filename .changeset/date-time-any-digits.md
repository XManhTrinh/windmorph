---
'@windmorph/react': patch
---

Fixed: `DateField`, `DatePicker`, `DateRangePicker` and `TimePicker` take the digits of every keyboard (Arabic, Persian, Devanagari, an input method's full-width ones), as `TimeField` does; they disappeared as they were typed.
