---
'@windmorph/react': patch
---

Fixed: in a server-rendered page read with reduced motion, `LoadingIndicator` and `Carousel` no longer warn of a hydration mismatch. The indicator jumped a quarter turn as it started, and a multi-browse or hero `Carousel` kept the layout for scaling items, with no padding before the first one.
