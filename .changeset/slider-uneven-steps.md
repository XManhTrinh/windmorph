---
'@windmorph/react': patch
---

Fixed: with a `step` that doesn't divide the range, a `Slider` or `RangeSlider` with `ticks` draws its stops at the values the thumb takes, the last one short of the end. They were spread evenly up to the end, beside the thumb.
