---
'@windmorph/react': patch
---

Fixed: a swipe that starts and ends on a button with a tooltip no longer opens the tooltip after the finger has lifted, where the page handles the drag itself (`touch-action`). A finger that moves more than 10px isn't a long press.
