---
'@windmorph/react': patch
---

Fixed: the reset of a form sets both thumbs of a `RangeSlider` back to its `defaultValue`, and `onChange` hears that range once; each thumb stopped at where the other had been moved to, which left a range nobody chose.
