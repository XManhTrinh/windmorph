---
'@windmorph/react': patch
---

Fixed: a range typed in `DateRangePicker` can't go past an unavailable day, as in its calendar: such an end shows "Date not available", and a start before one begins a new range.
