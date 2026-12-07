---
'@windmorph/react': patch
---

Fixed: `useScrollRestoration` keeps a page's position when the person leaves it by a press made before the page has hydrated (a slow device, a link pressed as soon as it shows): React delivers that press once it has hydrated, before the hook was listening, so Back returned the pane to the page's old position, or its top on a first visit. The hook now also takes the page's position as it starts listening. A press made before the page's script has run at all is followed by the browser as a new page, and its position is still not kept.
