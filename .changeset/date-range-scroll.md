---
'@windmorph/react': patch
---

Fixed: scrolling the months of `DateRangePicker` renders them only as others come into view, not on every scroll event, so `isDateUnavailable` is asked far less often.
