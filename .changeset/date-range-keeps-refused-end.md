---
'@windmorph/react': patch
---

Fixed: typing one end of a `DateRangePicker` keeps a text the other field refused, with its error, and the range stays refused. The other field was filled with the date just typed, so a range of one day nobody had entered looked valid and could be saved. It's kept too when the app sets the new range later, as in a transition.
