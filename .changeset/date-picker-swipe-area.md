---
'@windmorph/react': patch
---
Fixed: A horizontal swipe changes the month wherever the calendar shows its days: over the month row, the weekday row and the six weeks, and in the full-screen picker a phone's `DateField` opens, anywhere below the header's divider. A swipe that starts on a day counts too (it was lost there) without picking the day; a tap still picks a day, a vertical drag still scrolls, and the year list still scrolls.
