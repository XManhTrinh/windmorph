---
'@windmorph/react': patch
---

Fixed: an uncontrolled field shows its default as soon as a form action resets the form, as a plain input does, where it kept the old value until the action ended.
