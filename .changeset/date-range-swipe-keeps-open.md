---
'@windmorph/react': patch
---

Fixed: in a `DateRangePicker` with `monthLayout="paged"`, a swipe to another month after choosing the start leaves the range open for its end; it ended the range on a day nobody picked.
