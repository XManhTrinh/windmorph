# Plan: Back closes the overlay on top

Status: **approved 2026-12-05, built** (amended while building: decisions 5, 6 and 10, and the modal surfaces hold no CloseWatcher)

## Problem

An app reported that dialogs and sheets ignore Back. Android's back gesture, the iPhone's edge swipe and the browser's Back button all leave the page underneath, so a person writing in a dialog loses what they typed. On Android and iOS, Back closing the surface on top is what people expect, and `<dialog closedby="closerequest">` already behaves that way. The core's dialogs and sheets are React Aria modals, not native `<dialog>` elements, so only Escape closes them today.

## What closes on Back, and how

| Surface | Back closes it | How |
|---|---|---|
| `Dialog` (basic and full-screen), modal `BottomSheet`, modal `SideSheet`, `PickerDialog` (date and time pickers), the modal `NavigationRail` | Yes | A history entry (below) |
| Menus and select lists (the option list under `Select`, `Autocomplete` and the docked pickers) | Yes, on Android's back gesture | CloseWatcher only: a history entry for every menu would make Back go through each one a person ever opened |
| Standard (non-modal) sheets, the standard rail, tooltips | No | They don't block the page, so Back keeps going back |

**Why a history entry, not CloseWatcher alone.** CloseWatcher (Chrome and Edge from 126, Firefox from 149 and Firefox for Android from 158; not in Safari through 27.2, checked 2026-12-05) gets Escape and Android's system back. The desktop browser's Back button and the iPhone's edge swipe are history navigations, which no CloseWatcher sees. So a modal surface adds one history entry for the page's own address while it's open, and Back takes that entry away: the surface closes and the page stays. Android's gesture is a Back too, so the entry covers it; a modal surface holds no CloseWatcher, which would also take Escape (already React Aria's) and close the surface without taking its entry away.

## Decisions

| # | Decision | Value |
|---|---|---|
| 1 | One primitive | `useCloseOnBack({ open, onClose, modal, enabled })` in `/primitives`, exported so Pro's own overlays use it too. Every surface in the table calls it; none writes its own |
| 2 | The prop | `closeOnBack` on each surface, default `true`; `false` leaves Back to the page (an app that ties the surface to its own route, or handles Back itself). `closedBy="none"` turns it off too, since the person may not close that surface |
| 3 | One path for every close | Back calls the same `onOpenChange(false)` as Escape, so an app that asks first ("Discard your draft?") on Escape asks on Back too, with no new API |
| 4 | Asking first | If the surface is still open after the app handles the request (its controlled `open` stayed `true`), the hook adds its history entry again (and a new CloseWatcher), so the next Back asks again rather than leaving the page. A browser may refuse a CloseWatcher made without a press in between (its rule against trapping Back); Back then leaves the page, as the browser intends |
| 5 | The entry | `history.pushState({ ...history.state, __windmorphOverlay: { base, open } }, '')`: the same address, the router's own state copied over (Next.js keeps its tree in `history.state`). `base` names the page entry the overlays opened on (stamped on it with `replaceState`), `open` lists the overlays open on this entry, oldest first. Nothing changes in the address bar |
| 6 | Closing another way | Closed by its own button, Escape or the app, the surface **never steps through history**: a router running a navigation of its own (a dialog's "Save", then `router.push`) has it cancelled by a back step, since the App Router drops a pending navigation for a popstate. The entry is marked `spent` instead (`replaceState`), and a Back that leaves a dead entry (spent, or left from before a reload) goes one step further, only backwards and only within one page (a shorter mark of the same `base`, or the same address where the Pages Router replaced the state), so no Back is a press that does nothing. A surface opened on a spent entry takes it over, so closing one dialog and opening another leaves one entry |
| 7 | Nested surfaces | Each modal surface adds its own entry, so Back closes the one on top first; the CloseWatchers stack in the same order |
| 8 | Scroll restoration | `useScrollRestoration` passes over popstates between a page and its own overlay entry, so closing a dialog by Back never restores a scroll position |
| 9 | Server rendering | Nothing runs until the surface opens on the client |
| 11 | Routers that rewrite the state | A router may replace the entry's state without the mark (the App Router's refresh, the Pages Router after a Back and as it starts on a reload). The module keeps the mark it last saw for the address (read once as it loads, too, before a router starts), uses it when the state has lost it and stamps it back before adding an entry; ids carry a per-document prefix, so a reloaded entry's old ids never match a dialog opened again |
| 10 | The cost of decision 6 | A dialog closed by a button leaves a dead entry: Forward from the page before it lands there and the next Back passes it, and a navigation from inside a dialog leaves it under the new page, so Back from there returns to the dialog's page (closed) first. No step ever closes the wrong thing or leaves the page early |

## Risks to check while building

- **Next.js App and Pages Routers:** Back from an overlay entry must not re-render or reload the page, and `router.push` from inside an open dialog must leave one clean entry. `apps/next-playground` gets a page for each router.
- **Escape twice (menus):** CloseWatcher also gets Escape; React Aria's dismissal calls `preventDefault` on it, so the watcher isn't asked to close.
- **iOS edge swipe** shows the page's own snapshot (same address), then the surface closes: checked on a phone over Wi-Fi.
- **Exits:** a surface closed by Back still plays its exit motion.

## Tests

- Unit (`utils/close-on-back.test.tsx`, jsdom's history with a stand-in `CloseWatcher`): Back closes the top surface only; off and non-modal add no entry; an app that keeps the surface open gets its entry back; closing by a button never steps and marks the entry spent; a Back leaving a spent entry goes one step further; reopening reuses it; StrictMode adds one entry.
- Unit (`utils/close-on-back.surfaces.test.tsx`): Back closes `Dialog`, `BottomSheet`, `SideSheet`, `PickerDialog` and the modal rail; `closeOnBack={false}` and `closedBy="none"` add no entry.
- Browser (`apps/next-playground/e2e/close-on-back.spec.ts`, Chromium, both routers, production and dev with StrictMode): Back closes the dialog and the page stays (address, typed text); after a close by its button, by Escape, or twice, one Back leaves the page; "Save and go" lands and Back returns to the page, then leaves it; a dialog that asks first asks on every Back; nested dialogs close top first, also after a Back and a reopen; the router rewriting the state (refresh, replace) then Back or Cancel; a reload on the dialog's entry. The Storybook specs of the menus, select, sheets, pickers, dialogs and scroll guards pass with Chromium's CloseWatcher. Firefox and WebKit aren't in the suite: their Back is the same history step, checked by hand.
- By hand before release: desktop Chrome's Back button, Android's gesture and the iPhone's edge swipe (`page.goBack()` isn't the real button).
- Docs site: a "Back closes it" note on each surface's page, and `closeOnBack` in its props table.

## Pro

Pro's overlays built on these surfaces (`ConfirmDialog`, `MediaViewer`, `ImageCropDialog`, the emoji picker's and video settings' bottom sheets) follow with no change; Pro's own popover and pickers use `useCloseOnBack` (Pro's plan).

## Release

A minor feature in 0.2.x (Back now closes surfaces that used to leave the page; `closeOnBack={false}` restores the old behaviour). A changeset in the core, then Pro moves its `CORE_SHA`.
