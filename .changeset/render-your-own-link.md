---
'@windmorph/react': patch
---

Added: `render` takes your router's own link, with all of its options, on every component that takes `href` (`<Button render={<Link href="/trips" replace />}>`), and `Carousel` has `itemRender`. The items of interactive lists take only `href`.
