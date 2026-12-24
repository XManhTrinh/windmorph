---
'@windmorph/react': patch
---

Fixed: after a form's reset, a `DateField` or `TimeField` whose `defaultValue` is a new one on every render (the time it is) takes it once; it took each one its own `onChange` brought, until React stopped the page with an error.
