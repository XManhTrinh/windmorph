---
'@windmorph/react': patch
---

Fixed: a `DateField` that leaves the page while its text is refused (unmounted, given a new `key` or hidden) calls `onInvalidChange(false, null)`, so an app's Save no longer stays held by a field that isn't there.
