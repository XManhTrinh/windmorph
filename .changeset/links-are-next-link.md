---
'@windmorph/react': patch
---

Changed: in Next.js, library links are drawn by `next/link`, so they prefetch and show a page's loading state at once. Needs Next.js 15.3 or later, and with Windmorph Pro, 0.2.26 or later: update the two together. Before updating: an address that does something when it is asked for (signing out, an export) must be a button, since Next.js may now ask for it when it is on the screen; in the Pages Router pass `link={Link}` to `NextRouterProvider`; a `RouterProvider` of your own inside it stays, and your link goes in `link` too; a test that expects a link to call a mocked `router.push` should look at the link's address instead. A link that becomes disabled, or stops being it, is drawn afresh with its content: for a wait use `pending`. To turn prefetching off, pass a `link` that sets `prefetch={false}`.
