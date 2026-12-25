---
'@windmorph/react': patch
---

Fixed: `DateRangePicker` asks `isDateUnavailable` far less often and draws fewer months: scrolling renders them only as others come into view, not on every scroll event, the months between the focused day and the ones in view are left out, and while a range is being picked the days it can take are looked up once, not again for every day the pointer passes. Tab still reaches the calendar's day after the months are scrolled with the mouse.
