# Plan: library links are `next/link`

Status: **approved and built 2026-12-03** on `feat/next-link`, waiting for its audit and release. Before the build, a throwaway trial ran on this design and was removed (see "What the trial showed").

## Goal

**An app uses its framework's own APIs, and the library adds the look** (decided 2026-12-03). In a Next.js app the link is Next's `next/link`, imported by the app from `next/link`; the library has no link of its own there. The rule every decision is checked against: **a library link behaves as `next/link` does, whichever of the two is updated.** `next/link` draws the link and navigates; the library adds the look, the press states and the focus ring, and copies, lists or filters none of its options. In a plain React app the same API takes that app's router link. Below, "the app's link" always means that: the framework's link as the app imports it.

## The problem

`NextRouterProvider` gives React Aria `router.push`, and the library draws its own `<a>`. Links open the right page without a reload, but what `next/link` adds is missing:

| `next/link` | Library links today |
|---|---|
| Navigation without a reload | Yes |
| `onNavigate` | `useNavigationGuard` only |
| `prefetch` (on by default) | **No** |
| `replace`, `scroll` | **No**: `navigate` drops React Aria's second argument |
| `transitionTypes` | **No** |
| `useLinkStatus` | **No** |
| `href` as an object, typed routes | **No**: `href` is a string |

Measured on an app's production build (2026-12-03, Next 16.4.6): no prefetch request is sent, and with a server one second away nothing changes for 1,060ms after a press, though the route has a `loading.tsx`.

`router.push` is public and right for navigating from code. It is the wrong base for a link: in the App Router `next/link` doesn't call it. Both call Next's internal navigation, and the link passes its own instance and prefetch setting where `push` passes `null` (Next 16.4.6, `app-dir/link.js`, `sequential-router-queue.js`). So no link built on `push` can have `useLinkStatus`, however much is copied.

## How an app uses it

```tsx
import Link from 'next/link';

// The main way: the card is Next's link, with all its options, typed by the app's Next version.
<Card render={<Link href="/trips/kyoto" prefetch={false} replace />}>…</Card>

// The short form: drawn by next/link with its defaults.
<Card href="/trips/kyoto">…</Card>

// Content with no press behaviour of its own (a plain card, a picture, text) goes inside the link, as today.
<Link href="/trips/kyoto"><Card>…</Card></Link>
```

A `Button` or a pressable card inside a `Link` is a control inside a link, which HTML doesn't allow. The docs say so, and show `render` first.

## Decisions

| # | Decision | Value |
|---|---|---|
| 1 | Any option | `render`: an element, the app's own link, on every component that takes `href` (decision 8). The component renders that element, adds its classes, attributes, handlers, ref and children, and leaves the rest of its props alone. One of `render` and `href` is given, never both: `render` is a member of its own in each props union, with `render?: undefined` on the others and `href?: undefined` on it, so the types still hold through `Omit` in components that extend them. `MenuItem` and `ListItem` are the exception: their props are interfaces that apps extend, so both can be written there, and drawing both throws |
| 1a | What `render` accepts | One element. On a long page React sends an element from a Server Component as a lazy one (past 3,200 characters of props in a row), which can't be cloned or read, so `render` is resolved with `Children.toArray` before anything reads it, and suspends if it isn't there yet. `undefined`, `null` and `false` count as not given, as with any React child. A string, a fragment, several elements, or both `render` and `href` from JavaScript throw an error that names the component, in development and production |
| 2 | The short form | `href` is drawn by the link component from a context: a plain `<a>` by default, `next/link` inside `NextRouterProvider` |
| 3 | Plain React | Both are the core's, and neither knows Next: `render` takes any router's link (`<RouterLink to="/x" />`), and a public `LinkProvider` sets the component `href` uses. That component is given `href`, so a router whose link takes `to` needs a three-line adapter, which the guide shows for the common routers. `NextRouterProvider` is built on it. An app that sets neither has exactly today's behaviour, its own React Aria `RouterProvider` included |
| 4 | Whose `next/link` | `next` is a peer dependency, so the installed one. `NextRouterProvider link={AppLink}` replaces it with an app's own wrapper; from a Server Component that must be a client component, since `next/link` itself can't be passed as a prop from there |
| 4a | The Pages Router | `href` is drawn by `next/link` only when the app passes it: `<NextRouterProvider link={Link}>` in `_app`. Next doesn't bundle the library on the server there, so the library's own import writes addresses without the `basePath` (seen in the trial), and `trailingSlash` and `i18n` come from the same build values. Without `link`, links there stay exactly as today, so no app breaks by updating. `render` works either way. The provider tells the routers apart with `next/compat/router` |
| 5 | No options of our own | No `linkOptions`, no `prefetch` or `replace` on components, no types filled in from Next. A default for a whole app is a wrapper in `link` |
| 6 | Who navigates | The app's link. React Aria keeps press, focus and keyboard, and is told the click is taken. Where a link is drawn by neither `render` nor a link component, React Aria navigates as today. A `RouterProvider` an app nested inside `NextRouterProvider` (to add a locale, say) no longer decides for links drawn this way, so such an app adds its own link with `link` **and keeps the `RouterProvider`**, which rows and formatted text still use |
| 6a | Types | `link` and `LinkProvider`'s component are an `ElementType`: with typed routes, Next's own `Link` doesn't fit a component that takes a plain string. So `href` is a plain string, and only `render` checks an app's routes |
| 7 | Merging | The element's own `onClick`, `onMouseEnter`, `onTouchStart` and other handlers run as well as the component's; classes go through `cn()` with the app's last; styles and refs are merged, and a `className` or `style` given as a function (some routers' links take one, with whether the link is active) stays one: the link gets a function that calls it with what the router passes, then merges. An `id`, `aria-*`, `data-*`, `target`, `rel` or `download` on either is kept; where both set one the component's prop wins (`tabIndex` excepted, since React Aria always gives one: the element's wins, but not in a menu, whose arrow keys move between the items), and a prop left `undefined` never wins. What follows from `target` (a default `rel`, the new-tab icon and its words for screen readers) is worked out after merging. A pending link's and a carousel drag's clicks reach no handler, as today. The component's children are the link's |
| 8 | Where | See "Every component with an address" |
| 9 | Prefetching | As `next/link` does it, so on by default, also for `href`. A closed menu's links aren't on the page, so they prefetch when it opens. Next counts a link that is in place but `invisible` as seen, so the rail group's columns that aren't showing skip their content (`content-visibility: hidden`), or every group's pages would be fetched. `display: none` would break the column's opening. To prove in the build: no prefetch, the opening and the switch between groups unchanged, and a pinned column's scroll kept; a browser without it only prefetches more. Links people typed (formatted text) are the exception: they stay as today, so a reader's browser never asks the app's server for an address a stranger wrote. An app opts in with `renderLink`. So is a file: `href` with `download` is drawn as a plain `<a>`, since `next/link` would ask the server for it as soon as it is on the screen. `LinkProvider` takes `null` for "no link component", which is how formatted text does it |
| 10 | Disabled and pending | A disabled link stays an `<a>` without `href` (`next/link` can't be drawn without one), so it neither navigates nor prefetches. With `render` it keeps the element's `id`, `aria-*`, `data-*`, class and style, so it keeps its name, and none of the router's options reach the page. A pending one is the app's link with its navigation prevented, except by `proceed()` (decision 11) |
| 11 | Guards | `useNavigationGuard` keeps its API and works for both forms, through `onNavigate` (always given, not only while a guard is active: starting a guard draws nothing again, so a form changed later would leave without asking; a `render` that is a plain `<a>` doesn't get it: it is the browser's to follow, as a link to another app on the same address must be, so the guard can ask only with the browser's own question, and the guide says so). The app's own `onNavigate` runs first, and the guard isn't asked if it stops the navigation. `proceed()` presses the same link again, with a click event of its own rather than `.click()` (which does nothing inside a click a script started, as Space on a menu item is, so a `proceed()` called straight away would be lost), so Next navigates with all of the link's options, read by nobody here. For that one press the handlers given to the component or to the element are skipped, and the click stops at the link. It gets past a link that has become pending since (a guard that saves first, then proceeds). The pass is for that one press and is always taken back, so it never lets a later press by unasked |
| 11a | `proceed()` after the link has gone | A menu closes when its link is pressed, so the link isn't on the page any more. The menu itself still is, so it draws the same link element again where it stands, inside the same contexts (a locale, a tenant), hidden and out of the tab order, presses it once and removes it. If the menu has gone too, drawing the copy fails (an error boundary is around it), or a press doesn't reach `onNavigate` for any other reason, the router goes to the pressed `<a>`'s full address (its `href` property, with the origin, so the `basePath` isn't added twice). The same goes for a link in a dialog, sheet or modal rail that closed. Only then are the link's options lost, and the guide says so |
| 12 | From code | `useGuardedNavigate` and the `RouterProvider` inside `NextRouterProvider` take `replace` and the router's own options (`Parameters<typeof router.push>[1]`), passed on unread |
| 13 | `basePath`, `trailingSlash` | Stay on `NextRouterProvider` for an app's own React Aria links. Links drawn by `next/link` get the raw address, and Next writes both itself |

## Every component with an address

| Component | `render` |
|---|---|
| `ButtonBase` and what passes everything to it: buttons, icon buttons, chips, navigation items, FABs | Yes |
| `Card`, `SplitButton` (its leading half), `FabMenu`'s items and other components that look at `href` first | Yes, each changed to look for `render` too |
| `ListItem` in a plain list | Yes. Only the headline is inside the link, so `useLinkStatus` works there and not in the trailing content |
| `ListItem` in a list with `onAction`, a selection, reordering or expanding | **No:** the row can't be an `<a>`, and the library can't read an address from any router's link. `href` works as today, through the router. `render` throws an error that says so |
| `MenuItem`, also in a selectable menu | Yes. React Aria knows a link by its item's `href`, so the item is marked as one inside: it is never checked, and the menu closes, also where several items can be chosen (today it stays open there). The mark never reaches the page |
| `Carousel` (`itemHref`) | `itemRender(index)` beside it |
| Pro: `Link`, `Avatar`, the side panel rail, the comment row, the message field's trigger | Yes, each changed to look for `render` too |
| Pro: `AvatarGroup` (`overflowHref`) | `overflowRender` beside it, and an avatar with `render` counts as a link in the group |
| Pro: the data table's rows (`rowHref`), the tree's (`node.href`) | **No**, as the interactive list's rows: the row navigates, and the link inside it only offers the address to a new tab or a copy. They work as today |
| Pro: the navigation rail group | Yes. It finds items and the current page by their address, so an item counts with `href` or `render`, and one with `render` takes a `path` to match; without it, it is never the current page unless it says `current`. The group's own button takes `render`, and without one or an `href` it is the first item's link, without that element's `id`, ref and `aria-*` |
| Pro: `SkipLink` | Not needed: it goes to a place on the same page. It is cut off from the link component as formatted text is, or Next would prefetch the page it is on |
| Pro: formatted text | `renderLink`, as today (decision 9). Only its two default links are cut off from the link component, not what `renderLink`, `renderMention` and `renderTag` return |

The core exports the link element and its hook from `/primitives`, for Pro and for apps' own components. In development, a component whose `render` turned out not to be an `<a>` with an address warns, since a keyboard can't reach it (a disabled link, which has no address, doesn't).

Tabs have no `href`. The build starts by searching both packages for `href`, and a component missing from this table is added to it.

## What stays different from `next/link`

Said in the guide, so nobody finds out by surprise:

- **Rows that aren't links:** a `List` row with `onAction`, a selection, reordering or expanding can't be an `<a>`, nor can a data table's or a tree's. They take `href`, navigate with the router and don't prefetch. An app that needs a full `next/link` there puts one in the row's content, where the row may hold controls: a list with `onAction`, reordering or expanding, or a table without `rowHref` (with it, the first cell is a link already). A list that is only a selection is a list box, whose options can't hold a link.
- **A disabled link** (decision 10).
- **`legacyBehavior` and `passHref`:** deprecated by Next, and not supported with `render`.
- **The Pages Router** needs `link` (decision 4a), and has no link status in Next itself.
- **`proceed()` for a link whose menu, dialog or sheet has gone** (decision 11a).
- **Two places for a locale:** `link` for links, `RouterProvider` for rows and formatted text (decision 6).
- **An app's wrapper** gets only what it passes on: one that drops `onNavigate` isn't guarded, and one that drops the ref or handlers loses press states. Without the ref, a link in a menu that closed is followed by its address, without its options. One that draws a plain `<a>` takes `onNavigate` out, or React warns about it.
- **One ref for the link's life:** a new ref has `next/link` stop watching the element and drop what it was fetching, so the component's, the app's and a trigger's (a tooltip's, on every icon button) are merged once (`useMergedRef`), not on every render.

## When Next changes

- **The library relies on four things:** `next/link` draws an `<a>`, passes on unknown props and the ref, calls `onClick` before navigating and leaves a prevented click alone, and calls `onNavigate`. The first and last are documented; the other two are how it has always worked, and tests hold them. Nothing is imported from `next/dist`.
- **And on one of React Aria's:** its click handlers leave a click alone that is already prevented. The same tests hold it on every React Aria update.
- **And on `Children.toArray`** resolving a lazy element, which the long-page test holds on every React update.
- **An added, renamed or removed prop** needs nothing here: the app writes it on its own `Link`, with its own types.
- **The peer range is `>=15.3.0`, with no upper limit** (`onNavigate` and `useLinkStatus` came in 15.3). A limit would stop an app installing the next major until a release here, which is the dependence this plan removes.
- **CI runs the playground** on the oldest supported Next, on the newest, and weekly on canary, so a break of those four is known before Next releases it.

## What the trial showed

Next 16.4.6, production builds in Chromium, with a route that takes 1.2s and has a `loading.tsx`. It covered `Button` in both forms and `MenuItem` with `href`:

| Check | Result |
|---|---|
| Loading state after a click | 75ms for `href`, 77ms for `render`, 69ms for a plain `next/link` |
| Prefetch, `useLinkStatus`, `replace`, object `href`, an unknown attribute | As on a plain `next/link` |
| `render` given by a Server Component | Works, in production and in development |
| Navigations per press, by click and Enter, menu included | One. Space wasn't tried: see build step 3 |
| New tab (`target`, modifier), other sites, disabled, pending | As today |
| Turbopack and webpack, `basePath`, the package in `serverExternalPackages` | The same; the base path is written once |
| Pages Router with a `basePath`, `href` form | **Wrong address**: decision 4a |
| `proceed()` by pressing the link again | Works, but the app's `onNavigate` ran twice, and from a closed menu the page reloaded: decision 11 |

The trial's page was short, so it never met a lazy element (decision 1a); that came from reading and running React's server code.

**Not tried in the trial:** Next 15.3 (from its version history only), `render` on a menu item, `List`, `Carousel`, Pro's links, other routers, Firefox, Safari and touch.

## What the build showed

- **Next 15.3.0:** the link suites pass (57). It shares what it fetched ahead between addresses that differ only in their query, so the playground's links have paths of their own. The server-components suite doesn't run there: its React can't render a context a Server Component creates, which has nothing to do with links.
- **Firefox, Safari's engine and a touch phone:** the link suite passes, after one fix. In Safari React Aria opens a menu link the second time with a key press that names no key, so Space asked a guard twice.
- **The rail group:** with the real `next/link`, removing `content-visibility` makes the hidden groups prefetch, and removing the remembered height loses a pinned column's scroll; with both, neither happens, and the first open still grows frame by frame.

## Build order

Each step ends with its tests passing:

1. The link element, `LinkProvider`, `render` and `href` on `ButtonBase` and the components on it; one press, one navigation.
2. `NextRouterProvider`, the guard and the options from code.
3. `Menu` (React Aria's item hook navigates by itself when it sees an `href`, so the item hands it a click that counts as taken; and on Space it clicks the item on key down and the link again on key up, so the second is left out: today Space opens a menu link twice, seen in Chromium), `List` and `Carousel`.
4. Pro, against that core before it is released: its components in the table, and its peer range.
5. Docs and changesets in both, then both releases together.

## Tests

- **Playground, production build, a slow server:** a visible link sends a prefetch, and the loading state shows before the server answers. Unit tests can't see this, which is how it was missed.
- **One list of link components,** run through the same cases in both forms: one navigation by pointer and by keyboard, a modifier, `target`, `download`, another site, a fragment, disabled, pending. A new component with `href` that isn't in the list fails the test.
- **Space on a menu link,** held for 100ms in a real browser, with no selection, a single and a multiple one: one navigation, one `onAction`, one question from a guard, and the menu closes.
- **Parity:** the same cases on a plain `next/link` beside it, with the same result expected, so the test follows Next.
- An unknown prop on `render`'s element reaches it untouched. Handlers on both sides run once; classes, styles and refs are merged.
- `render` from a Server Component, on a page long enough for lazy elements (24 cards with long classes), in production and development.
- The Pages Router with `basePath`, `trailingSlash` and `i18n`, with `link` and without: the server's address is right, written once, with no hydration warning.
- Type tests: both props, neither, and each alone, on `ButtonBase`, `Card` and Pro's `Link`; `link={Link}` with typed routes.
- The wrong things in `render`: each throws its error.
- The guard: a form changed after the link was drawn, in a part of the page that isn't drawn again, still asks. Stopped, then `proceed()`, straight away and later, by pointer, Enter and Space, with a `basePath`, with `replace` and `scroll={false}`; the handlers given to the component and the element run once; from a closed menu without a reload, with a wrapper that needs a context from below the provider, in Strict Mode too; on a link that became pending in between.
- A plain React app: `render` and `LinkProvider` with a router's link (one whose `className` is a function too), `RouterProvider` alone, and nothing at all.
- A wrapper that adds a locale, with a button, an interactive row and formatted text on one page: the same addresses.
- The rail group: a group that isn't showing sends no prefetch, with reduced motion too; its first open has frames between closed and full width, and a pinned column keeps its scroll after another group showed.
- `target="_blank"` on `render`'s element: the words, the icon and `rel`.
- Axe, and the `router-links` tests unchanged. The `navigation-guard` tests that expect a link to call a mocked `router.push` are rewritten for rows and code, and their link cases move to the playground, where `next/link` runs. The main entry still never imports Next. Bundle sizes: the link element is one shared module of about 3 kB gzipped before minifying (the menu's part, for a link that has gone, is in a module of its own), so each component with a link measures that much more and the budgets were raised for it (2026-12-03).

## Docs and release

- The Next.js guide (the three forms above, prefetching and its cost on long lists, what stays different, a link to an address that changes something, such as signing out, being a button instead), a plain React guide, the props tables and `docs/architecture.md`.
- **0.2.x, core and Pro together** (2026-12-03): the next patch of each. Pro's peer range moves to that core version, so its release is ready before the core's goes out. Since an app gets this with an ordinary update, the changeset says plainly, first, that links now prefetch.
- The changeset opens with a checklist for updating: links now prefetch, and how to turn it off; before updating, look for an `href` to an address that does something on `GET` (signing out, an export), since Next may now ask for it when it is on the screen; a nested `RouterProvider` (keep it, and add `link`); tests that mock `useRouter` and expect a link to call `push`; Next 15.0 to 15.2 no longer supported.
- The docs site's `IntentLink` goes into `render` where a component is used, its rail's items above all.

## Decided on approval (2026-12-03)

1. `render` with the framework's link is the main way, and `href` the short form.
2. Links prefetch by default, as `next/link` does.
3. The oldest Next is 15.3, with no upper limit. The repo itself moves to the latest Next in the same work.
4. The release is 0.2.x.

## Audit

Five rounds on 2026-12-03, by readers who hadn't written it, each finding fixed above. Critical, important and minor: 2, 8, 7; then 1, 1, 9; then 0, 7, 8; then 0, 2, 2; then 0, 2, 2. The last round's four fixes haven't been read again: `proceed()` on a pending link, Space on a menu link, the menu closing with a multiple selection, and `SkipLink`.
