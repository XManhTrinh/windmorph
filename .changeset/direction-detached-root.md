---
'@windmorph/react': patch
---

Fixed: a component rendered in an element that isn't in the page yet keeps the locale's direction, and takes the page's once it's there. In Chromium its arrow keys went from left to right on a right-to-left page.
