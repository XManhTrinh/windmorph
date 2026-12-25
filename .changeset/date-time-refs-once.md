---
'@windmorph/react': patch
---

Fixed: a `ref` callback on `DateField`, `TimeField`, `DatePicker` or `DateRangePicker` runs once when the element is added, and the cleanup it returns runs when it's removed; it ran on every render, and the cleanup never.
