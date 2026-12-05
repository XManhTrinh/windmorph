# Plan: Back closes the overlay on top

Status: **approved 2026-12-05, built** (amended while building: decisions 5, 6 and 10, and the modal surfaces hold no CloseWatcher; amended after the first review the same day: decisions 2, 4, 7 and 10, and 12 to 17)

## Problem

An app reported that dialogs and sheets ignore Back. Android's back gesture, the iPhone's edge swipe and the browser's Back button all leave the page underneath, so a person writing in a dialog loses what they typed. On Android and iOS, Back closing the surface on top is what people expect, and `<dialog closedby="closerequest">` already behaves that way. The core's dialogs and sheets are React Aria modals, not native `<dialog>` elements, so only Escape closes them today.

## What closes on Back, and how

| Surface | Back closes it | How |
|---|---|---|
| `Dialog` (basic and full-screen), modal `BottomSheet`, modal `SideSheet`, `PickerDialog` (date and time pickers), the modal `NavigationRail` | Yes | A history entry (below) |
| `SearchBar`'s full-screen view | Yes | A history entry: it covers the page as a dialog does |
| Menus and select lists shown as a bottom sheet (`presentation="sheet"`, or `"auto"` on compact windows) | Yes | The modal `BottomSheet` they open in takes the history entry |
| Menus and select lists in place (the option list under `Select`, `Autocomplete` and the docked pickers) | Yes, on Android's back gesture | CloseWatcher only: a history entry for every menu would make Back go through each one a person ever opened |
| `SearchBar`'s docked view | No | It's a dropdown under the bar; Escape and a press outside close it |
| Standard (non-modal) sheets, the standard rail, tooltips | No | They don't block the page, so Back keeps going back |

**Why a history entry, not CloseWatcher alone.** CloseWatcher (Chrome and Edge from 126, Firefox from 149 and Firefox for Android from 158; not in Safari through 27.2, checked 2026-12-05) gets Escape and Android's system back. The desktop browser's Back button and the iPhone's edge swipe are history navigations, which no CloseWatcher sees. So a modal surface adds one history entry for the page's own address while it's open, and Back takes that entry away: the surface closes and the page stays. Android's gesture is a Back too, so the entry covers it; a modal surface holds no CloseWatcher, which would also take Escape (already React Aria's) and close the surface without taking its entry away.

## Decisions

| # | Decision | Value |
|---|---|---|
| 1 | One primitive | `useCloseOnBack({ open, onClose, modal, enabled })` in `/primitives`, exported so Pro's own overlays use it too. Every surface in the table calls it; none writes its own |
| 2 | The prop | `closeOnBack` on each surface, default `true`; `false` leaves Back to the page (an app that ties the surface to its own route, or handles Back itself). `closedBy="none"` turns it off too, since the person may not close that surface, unless `closeOnBack` is set: it wins (`closeOnBack ?? closedBy !== "none"`), so a dialog that turns `closedBy="none"` only while an action runs keeps its entry, and Back then calls `onOpenChange(false)`, which the app ignores while the action runs, and the entry is added again |
| 3 | One path for every close | Back calls the same `onOpenChange(false)` as Escape, so an app that asks first ("Discard your draft?") on Escape asks on Back too, with no new API |
| 4 | Asking first | If the surface is still open after the app handles the request (its controlled `open` stayed `true`), the hook adds its history entry again, so the next Back asks again rather than leaving the page |
| 5 | The entry | `history.pushState({ ...history.state, __windmorphOverlay: { base, open } }, '')`: the same address, the router's own state copied over (Next.js keeps its tree in `history.state`). `base` names the page entry the overlays opened on (stamped on it with `replaceState`), `open` lists the overlays open on this entry, oldest first. Nothing changes in the address bar |
| 6 | Closing another way | Closed by its own button, Escape or the app, the surface **never steps through history**: a router running a navigation of its own (a dialog's "Save", then `router.push`) has it cancelled by a back step, since the App Router drops a pending navigation for a popstate. The entry is marked `spent` instead (`replaceState`), and a Back that leaves a dead entry (spent, or left from before a reload) goes one step further, only backwards and only within one page (a shorter mark of the same `base`, or the same address where the Pages Router replaced the state), so no Back is a press that does nothing. A surface opened on a spent entry takes it over, so closing one dialog and opening another leaves one entry |
| 7 | Nested surfaces | Each modal surface adds its own entry, so Back closes the one on top first |
| 8 | Scroll restoration | `useScrollRestoration` passes over popstates between a page and its own overlay entry, so closing a dialog by Back never restores a scroll position |
| 9 | Server rendering | Nothing runs until the surface opens on the client |
| 11 | Routers that rewrite the state | A router may replace the entry's state without the mark (the App Router's refresh, the Pages Router after a Back and as it starts on a reload). The module keeps the mark it last saw for the address (read once as it loads, too, before a router starts), uses it when the state has lost it and stamps it back before adding an entry; ids carry a per-document prefix, so a reloaded entry's old ids never match a dialog opened again |
| 12 | A question inside the dialog | A dialog that asks first may render its question inside itself, so the question's effects run before the dialog's and it arms first: the dialog arming again after Back then waits while any surface armed after that Back is still armed (an arming order: each arming and each Back takes the next number, and one armed again keeps its Back's), on a waiting list the module goes through when a surface disarms and after each `popstate`. Back closes the question, and the dialog, still open, takes its entry again (taking over a spent one, as decision 6 does) |
| 13 | Fragments | A link to `#section` or `location.hash` set inside an open surface adds an entry with no mark, and fires `popstate`. A step to an unmarked entry whose address differs from the last one seen only by its fragment, while surfaces were open there, is that fragment's entry: it takes the mark, with the router's state from the entry it came from (the App Router's `popstate` handler reloads the page on a state without its `__NA` key, checked in Next 16.5), and nothing closes. Where the Navigation API gives the entry's index, a step back is never taken for a fragment's entry, so a jump back from an open dialog onto an older fragment of the page closes the dialog. Back from it returns to the dialog's entry, and the next Back closes the dialog |
| 14 | Before a user activation | Chromium's Back button skips an entry added before the page had a user activation (its rule against trapping Back), so a surface open from the start (`defaultOpen`) waits to add its entry until `navigator.userActivation.hasBeenActive`, checked at each press and key (a touch's `pointerdown` grants none, so `pointerup` checks again). Without the API it adds the entry at once |
| 15 | Robustness | `pushState` and `replaceState` are each in a `try` (Safari throws after too many calls in a short time): a refused entry never breaks opening a surface, and a surface whose entry was refused isn't armed, so a later `popstate` doesn't close it. Each surface's close runs in its own `try`, so one app handler that throws doesn't keep the others open; the error is reported (`reportError`, or thrown from a new task) |
| 16 | `SearchBar` | Its full-screen view covers the page as a dialog does, so it takes an entry while open (`closeOnBack`, default `true`); the docked view doesn't |
| 17 | Scroll restoration and long jumps | `isOverlayStep` reads only the entry being left, so a jump of several entries from an overlay's entry to another page (`history.go(-2)`, the Back button's list) is passed over by `useScrollRestoration` too: that page keeps the position it has. Accepted: such a jump from an open dialog is rare, and nothing is lost |
| 10 | The cost of decision 6 | A dialog closed by a button, or by Back, leaves a dead entry ahead of or under the page, and a navigation from inside a dialog leaves it under the new page, so Back from there returns to the dialog's page (closed) first. Forward onto a dead entry goes on forward where the Navigation API says there is somewhere to go (`navigation.canGoForward`: Chromium, and Firefox and Safari where they have the API); with nothing ahead, or without the API, that one Forward does nothing visible, and the next Back steps over the dead entry and leaves the page, as a Back from the page would. After the first Back that closed something, the module keeps listening for the rest of the document's life, and a page loaded afresh on a marked entry listens from the start. The Pages Router rewrites the state of an entry a Back lands on without the mark, so under it a dead entry reached that way is a plain entry afterwards, and Forward lands on it once. No step ever closes the wrong thing or leaves the page early |

## Risks to check while building

- **Next.js App and Pages Routers:** Back from an overlay entry must not re-render or reload the page, and `router.push` from inside an open dialog must leave one clean entry. `apps/next-playground` gets a page for each router.
- **Escape twice (menus):** CloseWatcher also gets Escape whenever its keydown isn't cancelled: a close request in the task of an Escape keydown is passed over, and the watcher made again, so Escape stays the surface's own.
- **iOS edge swipe** shows the page's own snapshot (same address), then the surface closes: checked on a phone over Wi-Fi.
- **Exits:** a surface closed by Back still plays its exit motion.

## Tests

- Unit (`utils/close-on-back.test.tsx`, jsdom's history with a stand-in `CloseWatcher`): Back closes the top surface only; off and non-modal add no entry; an app that keeps the surface open gets its entry back; closing by a button never steps and marks the entry spent; a Back leaving a spent entry goes one step further; reopening reuses it; StrictMode adds one entry; a question inside the dialog closes on Back and the dialog asks again; Forward onto a dead entry, then Back; Forward going on where `canGoForward`; no entry before a user activation (a stubbed `navigator.userActivation`); a history write that throws; a throwing handler; a fragment set inside the dialog.
- Unit (`utils/close-on-back.surfaces.test.tsx`): Back closes `Dialog`, `BottomSheet`, `SideSheet`, `PickerDialog`, `SearchBar`'s full-screen view and the modal rail; `closeOnBack={false}`, `closedBy="none"` and the docked search view add no entry; `closeOnBack` with `closedBy="none"` keeps the entry and takes it again after Back.
- Unit (`utils/use-scroll-restoration.test.tsx`): the `navigate` and `popstate` of a Back leaving an overlay entry are passed over; a real page change with an overlay mounted and closed is restored.
- Browser (`apps/next-playground/e2e/close-on-back.spec.ts`, Chromium, both routers, production and dev with StrictMode): Back closes the dialog and the page stays (address, typed text); after a close by its button, by Escape, or twice, one Back leaves the page; "Save and go" lands and Back returns to the page, then leaves it, and Forward from before the page lands on the page it went to; a dialog that asks first asks on every Back, with its question beside it or inside it; a link to a fragment and `location.hash` set inside the dialog close nothing, and Back then Forward over the fragment doesn't reload; Back, Forward, Back; nested dialogs close top first, also after a Back and a reopen; the router rewriting the state (refresh, replace) then Back or Cancel; a reload on the dialog's entry. The Storybook specs of the menus, select, sheets, pickers, dialogs and scroll guards pass with Chromium's CloseWatcher. Firefox and WebKit aren't in the suite: their Back is the same history step, checked by hand.
- By hand before release (`page.goBack()` isn't the real button): desktop Chrome's Back button, Android's gesture and the iPhone's edge swipe; a `defaultOpen` dialog on a fresh load, closed by the real Back button after the first press; Firefox's and Safari's Back button and Back, Forward, Back in each (neither is in the suite).
- Docs site: a "Back closes it" note on each surface's page, and `closeOnBack` in its props table.

## Pro

Pro's overlays built on these surfaces (`ConfirmDialog`, `MediaViewer`, `ImageCropDialog`, the emoji picker's and video settings' bottom sheets) follow with no change; Pro's own popover and pickers use `useCloseOnBack` (Pro's plan).

## Release

A patch in 0.2.x, as every release before 1.0 (Back now closes surfaces that used to leave the page; `closeOnBack={false}` restores the old behaviour). A changeset in the core, then Pro moves its `CORE_SHA`.
