---
'@windmorph/react': patch
---

Fixed: `useScrollRestoration` keeps a page's position when the person leaves it by a press made before the page has hydrated (a slow device, a link pressed as soon as it shows): React delivers that press once it has hydrated, before the hook was listening, so Back returned the pane to the page's old position, or its top on a first visit. The hook now also takes the page's position as it starts listening. A reloaded page the person scrolls before it has hydrated now stays where they put it, where the restore used to pull it back to the kept position and hold it there; with a fragment in the address the kept position still wins. A press made before the page's script has run at all is followed by the browser as a new page, and its position is still not kept.
