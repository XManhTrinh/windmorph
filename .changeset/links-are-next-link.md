---
'@windmorph/react': patch
---

Changed: in Next.js, library links are drawn by `next/link`, so they prefetch and show a page's loading state at once. Before updating: an address that does something when it is asked for (signing out, an export) must be a button, since Next.js may now ask for it when it is on the screen; a `RouterProvider` of your own inside `NextRouterProvider` stays, and `NextRouterProvider` also takes your link as `link`; a test that expects a link to call a mocked `router.push` should look at the link's address instead; and in the Pages Router pass `link={Link}`. To turn prefetching off, pass a `link` that sets `prefetch={false}`. Needs Next.js 15.3 or later.
