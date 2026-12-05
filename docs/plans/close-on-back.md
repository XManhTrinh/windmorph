# Plan: Back closes the overlay on top

Status: **proposed 2026-12-05**, awaiting approval

## Problem

An app reported that dialogs and sheets ignore Back. Android's back gesture, the iPhone's edge swipe and the browser's Back button all leave the page underneath, so a person writing in a dialog loses what they typed. On Android and iOS, Back closing the surface on top is what people expect, and `<dialog closedby="closerequest">` already behaves that way. The core's dialogs and sheets are React Aria modals, not native `<dialog>` elements, so only Escape closes them today.

## What closes on Back, and how

| Surface | Back closes it | How |
|---|---|---|
| `Dialog` (basic and full-screen), modal `BottomSheet`, modal `SideSheet`, `PickerDialog` (date and time pickers), the modal `NavigationRail` | Yes | A history entry, plus CloseWatcher where the browser has one (below) |
| Menus, select lists, the search view's suggestions, docked pickers and other dismissable popups | Yes, on Android's back gesture | CloseWatcher only: a history entry for every menu would make Back go through each one a person ever opened |
| Standard (non-modal) sheets, the standard rail, tooltips | No | They don't block the page, so Back keeps going back |

**Why a history entry, not CloseWatcher alone.** CloseWatcher (Chrome and Edge from 126, Firefox from 149 and Firefox for Android from 158; not in Safari through 27.2, checked 2026-12-05) gets Escape and Android's system back. The desktop browser's Back button and the iPhone's edge swipe are history navigations, which no CloseWatcher sees. So a modal surface adds one history entry for the page's own address while it's open, and Back takes that entry away: the surface closes and the page stays. Where the browser has CloseWatcher, a modal surface also holds one, so Android's gesture is a close request (with the browser's own rules against pages trapping Back) and takes the same path.

## Decisions

| # | Decision | Value |
|---|---|---|
| 1 | One primitive | `useCloseOnBack({ open, onClose, modal, enabled })` in `/primitives`, exported so Pro's own overlays use it too. Every surface in the table calls it; none writes its own |
| 2 | The prop | `closeOnBack` on each surface, default `true`; `false` leaves Back to the page (an app that ties the surface to its own route, or handles Back itself). `closedBy="none"` turns it off too, since the person may not close that surface |
| 3 | One path for every close | Back calls the same `onOpenChange(false)` as Escape, so an app that asks first ("Discard your draft?") on Escape asks on Back too, with no new API |
| 4 | Asking first | If the surface is still open after the app handles the request (its controlled `open` stayed `true`), the hook adds its history entry again (and a new CloseWatcher), so the next Back asks again rather than leaving the page. A browser may refuse a CloseWatcher made without a press in between (its rule against trapping Back); Back then leaves the page, as the browser intends |
| 5 | The entry | `history.pushState({ ...history.state, [key]: id }, '', location.href)`: the same address, the router's own state copied over (Next.js keeps its tree in `history.state`; a popstate to an entry without it reloads the page). Nothing changes in the address bar |
| 6 | Closing another way | Closed by its own button, Escape or the app, the surface takes its entry back with `history.back()`, **only while its entry is still the current one**: if the app navigated meanwhile (a link in the dialog), the entry is left in place, since going back would undo the navigation |
| 7 | Nested surfaces | Each modal surface adds its own entry, so Back closes the one on top first; the CloseWatchers stack in the same order |
| 8 | Scroll restoration | `useScrollRestoration` passes over popstates between a page and its own overlay entry, so closing a dialog by Back never restores a scroll position |
| 9 | Server rendering | Nothing runs until the surface opens on the client |

## Risks to check while building

- **Next.js App and Pages Routers:** Back from an overlay entry must not re-render or reload the page, and `router.push` from inside an open dialog must leave one clean entry. `apps/next-playground` gets a page for each router.
- **Escape twice:** CloseWatcher also gets Escape. React Aria's keyboard dismissal stays the only Escape path; the watcher's `close` is acted on only when no Escape `keydown` has just been handled.
- **iOS edge swipe** shows the page's own snapshot (same address), then the surface closes: checked on a phone over Wi-Fi.
- **Exits:** a surface closed by Back still plays its exit motion.

## Tests

- Unit (jsdom, with a stand-in `CloseWatcher` and `history`): Back closes the top surface only; `closeOnBack={false}` and `closedBy="none"` add no entry; an app that keeps the surface open gets its entry back; closing by a button removes the entry, except after a navigation; nested surfaces close in order.
- Browser (Playwright, Chromium, Firefox and WebKit): `page.goBack()` closes a dialog, a full-screen dialog and a modal sheet and the page stays (address, scroll, typed text); Back after closing by a button leaves the page; in the Next.js playground under both routers.
- Docs site: a "Back closes it" note on each surface's page, and `closeOnBack` in its props table.

## Pro

Pro's overlays built on these surfaces (`ConfirmDialog`, `MediaViewer`, `ImageCropDialog`, the emoji picker's and video settings' bottom sheets) follow with no change; Pro's own popover and pickers use `useCloseOnBack` (Pro's plan).

## Release

A minor feature in 0.2.x (Back now closes surfaces that used to leave the page; `closeOnBack={false}` restores the old behaviour). A changeset in the core, then Pro moves its `CORE_SHA`.
