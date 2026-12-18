---
'@windmorph/react': patch
---
Fixed: In `DateField`'s docked calendar, a neighbouring month's day past `max`, before `min` or turned away by `isDateUnavailable` looks disabled (38%), as the shown month's do; it took the neighbouring days' colour and looked available. Each day carries `data-unavailable` when it can't be chosen for one of those reasons.
