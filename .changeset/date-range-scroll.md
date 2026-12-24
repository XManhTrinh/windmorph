---
'@windmorph/react': patch
---

Fixed: `DateRangePicker` asks `isDateUnavailable` far less often: scrolling the months renders them only as others come into view, not on every scroll event, and while a range is being picked the days it can take are looked up once, not again for every day the pointer passes.
