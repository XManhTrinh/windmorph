---
'@windmorph/react': patch
---

Fixed: A `vibrant` `Menu` in a bottom sheet can be read: it shows the `standard` colours there, submenus included. Its text was made for the vibrant container, which a sheet doesn't draw, and was as low as 1.07:1 on the sheet's own surface.
