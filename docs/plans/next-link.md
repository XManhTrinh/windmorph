# Plan: library links are Next.js links (`@windmorph/react/next`)

Status: **draft, waiting for approval** (2026-12-03). Nothing is built.

## Goal

Inside `NextRouterProvider`, every library link (`href` on a `Button`, `ListItem`, `MenuItem`, `Tab`, …) does everything `next/link` does, and what Next adds to its link later reaches library links without a rewrite here.

## The problem

`NextRouterProvider` gives React Aria `router.push`. Links open the right page without a reload, but the library draws its own `<a>`, so what `next/link` adds is missing:

| `next/link` | Library links today |
|---|---|
| Navigation without a reload | Yes |
| `onNavigate` | `useNavigationGuard` does its job |
| `prefetch` (on by default) | **No** |
| `replace`, `scroll` | **No**: `navigate` drops React Aria's second argument |
| `transitionTypes` | **No** |
| `useLinkStatus` | **No** |

Measured on an app's production build (2026-12-03, Next 16.4.6): no prefetch request is sent, and with a server one second away nothing changes for 1,060ms after a press, though the route has a `loading.tsx`. Next shows a route's loading state at once only when it was prefetched.

The calls used now, `useRouter().push`, are public and stable. The risk is in copying `next/link`: each feature rebuilt here (prefetching above all, whose rules change between versions) would have to follow Next by hand. So the library renders Next's component instead of imitating it.

## Decisions

| # | Decision | Value |
|---|---|---|
| 1 | Who draws the link | The core gets one internal link element, read from a context: a plain `<a>` by default, `next/link` inside `NextRouterProvider`. The core's main entry never imports Next, and `@windmorph/react/next` has no link of its own: `next` is a peer dependency, so it is the app's installed `next/link`. An app with its own wrapper round it passes that instead (`<NextRouterProvider link={AppLink}>`) |
| 1a | Links the library doesn't style | An app uses `next/link` directly for them (a card, a picture, a plain link). The docs say so first; `href` on a component is for what needs the library's look and press behaviour, since a `Button` inside a `Link` would be a control inside a link |
| 2 | Where | Every place that draws an `<a>`: `ButtonBase`, `List`, `Menu` and `Carousel` here; the rail group and the data table's row links in Pro, through a public primitive |
| 3 | Who navigates | `next/link` does, so `replace`, `scroll`, `transitionTypes` and `useLinkStatus` are Next's own. React Aria keeps press, focus and keyboard |
| 4 | Options | One prop, `linkOptions`, on every component with `href`. The core's type is an empty interface; `@windmorph/react/next` fills it from `next/link`'s own props (without `href`, `children` and the DOM's), so a prop Next adds is typed and passed on with no change here |
| 5 | Prefetching | On, as `next/link` does it. `NextRouterProvider` takes `linkOptions` as the default for all links, and a link's own win |
| 6 | Guards | `useNavigationGuard` and `useGuardedNavigate` keep their API |
| 7 | Other links | `RouterProvider` stays for what isn't drawn by the link element (an app's own React Aria links, and the rows of a `List` with `onAction` or a selection, which can't be an `<a>` and so don't prefetch), and now passes `replace`, `scroll` and the rest through from `routerOptions` |
| 8 | Outside Next | Unchanged: a plain `<a>`, with an app's own `RouterProvider` if it has one |

## When Next changes its API

- **Only public entries:** `next/link` and `next/navigation`. Nothing from `next/dist`.
- **An added prop** works through `linkOptions` (decision 4).
- **A removed or renamed prop** is a type error in the app that uses it, as with `next/link` itself.
- **A new major can still break something.** The peer range is `>=15.0.0` today, which promises versions that don't exist yet. It becomes the majors that are tested, and a new one is added after the suite passes on it.
- **CI runs the playground** on the oldest supported Next, the newest release, and weekly on Next's canary, so a break is seen before its release.

## To prove first

A spike before the build. If one fails, the plan comes back with what was found:

1. **One navigation per press.** React Aria's click handler prevents the default when a `RouterProvider` is set, and `next/link` then does nothing. Its handler (3.53.1) does nothing when the hook was given no `href`, so the expected way is to leave it out of `useLink` where the context's element navigates.
2. **Menus.** `useMenuItem` opens links through the router itself. A menu link must navigate once, by pointer and by Enter, and close the menu.
3. **The oldest Next.** `onNavigate` and `useLinkStatus` came in 15.3, `transitionTypes` in 16.2. The guard rests on `onNavigate`, so the oldest supported version becomes 15.3.
4. **Server rendering** under both routers, with no hydration warning, and `basePath` written once, not twice.

## Tests

- **Playground, production build, a slowed server:** a prefetch request is sent for a visible link, and the loading state shows before the server answers. Unit tests can't see this, which is how it was missed.
- `prefetch={false}`, `replace` (Back skips the page), `scroll={false}` (the place is kept), and `useLinkStatus` in a link's content.
- Every component with `href` navigates exactly once, by pointer and keyboard. Modified clicks, `target`, `download`, other sites and disabled links behave as today.
- A guard stops the navigation, and `proceed()` finishes it with the link's own options.
- The existing `router-links` and `navigation-guard` tests pass unchanged, and bundle sizes stay in tolerance.

## Also in the change

The Next.js guide, the props tables, `docs/architecture.md` (§11), a changeset that says links now prefetch, and how to turn it off. The docs site's own `IntentLink`, which wraps `next/link` to prefetch, is reviewed against the new options.

## Questions

1. **Prefetch on by default?** Recommended: yes, as `next/link`. It sends more small requests to the app's server, so a long list can turn it off.
2. **`linkOptions` as one prop, or `prefetch`, `replace` and `scroll` on each component?** Recommended: one prop. The core isn't tied to Next, and new options need no change in any component.
3. **Limit the peer range to tested versions (`^15.3.0 || ^16.0.0`)?** Recommended: yes. Apps on 15.0 to 15.2 would have to update Next.
