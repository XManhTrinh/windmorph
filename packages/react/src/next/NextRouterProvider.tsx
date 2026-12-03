'use client';

// With their extensions: Next has no `exports` map, so plain Node ESM resolves only the files.
import { useRouter as usePagesRouter } from 'next/compat/router.js';
import NextLink from 'next/link.js';
import { useRouter } from 'next/navigation.js';
import { useMemo, type ElementType, type ReactNode } from 'react';
import { RouterProvider } from 'react-aria';
import { LinkContext, type LinkContextValue, type LinkHandle } from '../utils/link-context';
import { GuardProvider, useGuardRegistry } from './navigation-guard';
import { navigateWith, type NavigateOptions } from './navigate';

export interface NextRouterProviderProps {
  children?: ReactNode;
  /**
   * The link that draws every library link given by `href`. `next/link` by default in the App
   * Router; pass the app's own wrapper around it (one that adds a locale, or sets `prefetch`) to
   * have it everywhere. From a Server Component it must be a client component.
   *
   * In the Pages Router pass `next/link` itself (`link={Link}`, in `_app`): without it `href` opens
   * through the router, with no prefetching. A link given with `render` needs neither.
   */
  link?: ElementType;
  /**
   * The app's `basePath` (from `next.config`), for links that `next/link` doesn't draw (the rows of
   * an interactive `List`, an app's own React Aria links), so their address shows it: a path
   * starting with `/` gets it in front, while `#fragment`s and full URLs stay as they are.
   * Navigation goes through the router, which adds it itself, as `next/link` does.
   */
  basePath?: string;
  /**
   * The app's `trailingSlash` (from `next.config`), for links that `next/link` doesn't draw: `true`
   * adds a `/` to a path on this site (not to a file's, such as `/report.pdf`). Given either prop,
   * a path ends as Next writes it, so with `basePath` alone `/` is the base path itself (`/docs`,
   * not `/docs/`).
   * @default false
   */
  trailingSlash?: boolean;
}

// A path on this site written as Next's `Link` writes it (its `addBasePath`): the base path in
// front, then a trailing slash only when `trailingSlash` asks for one, never after a file's
// name. A fragment, a query alone and a full URL stay as they are.
function nextHref(basePath = '', trailingSlash = false) {
  const base = basePath.replace(/\/+$/, '');
  return (href: string) => {
    if (!href.startsWith('/') || href.startsWith('//')) return href;
    const split = href.search(/[?#]/);
    const rest = split === -1 ? '' : href.slice(split);
    const path = (base + (split === -1 ? href : href.slice(0, split))).replace(/\/+$/, '');
    if (trailingSlash && !/\.[^/]+$/.test(path)) return `${path}/${rest}`;
    return `${path || '/'}${rest}`;
  };
}

/** The event Next gives `onNavigate`. */
interface NavigateEvent {
  preventDefault: () => void;
}

/**
 * Has `next/link` draw every library link (`href` on buttons, cards, menu items, …), so it
 * prefetches and navigates as Next's own does, asking any active `useNavigationGuard` first. Links
 * that can't be an `<a>` (an interactive `List`'s rows) go through the Next.js router. Render it
 * once inside the root layout.
 *
 * For a link's own options give the link itself:
 * `<Button render={<Link href="/trips" prefetch={false} />}>Trips</Button>`.
 */
export function NextRouterProvider({
  children,
  link,
  basePath,
  trailingSlash,
}: NextRouterProviderProps) {
  const router = useRouter();
  const inPagesRouter = usePagesRouter() !== null;
  const guards = useGuardRegistry();
  // The Pages Router's server doesn't bundle this package, so the `next/link` imported here would
  // write addresses without the app's `basePath`, `trailingSlash` and `i18n`: only the app's own
  // import knows them.
  const component = link ?? (inPagesRouter ? null : (NextLink as unknown as ElementType));

  const links = useMemo<LinkContextValue>(
    () => ({
      component,
      routerProps: (pressed: LinkHandle) => ({
        // Always given: a guard that starts later doesn't draw the links again.
        onNavigate: (event: NavigateEvent) => {
          if (pressed.takePass()) return;
          let stopped = false;
          const stop = () => {
            stopped = true;
            event.preventDefault();
          };
          const own = pressed.own.onNavigate as ((event: NavigateEvent) => void) | undefined;
          own?.({ ...event, preventDefault: stop });
          if (stopped) return;
          // The address as it is now: the link may have left the page when the guard says go.
          const address = pressed.address();
          let asking = true;
          let go = false;
          guards.attempt(() => {
            if (asking) go = true;
            else pressed.press(address, () => router.push(address));
          });
          asking = false;
          // `proceed()` was called straight away, or nothing asked: Next carries on by itself.
          if (!go) event.preventDefault();
        },
      }),
    }),
    [component, guards, router],
  );

  return (
    <GuardProvider value={guards}>
      <RouterProvider
        navigate={(href, options) =>
          guards.attempt(() => navigateWith(router, href, options as NavigateOptions | undefined))
        }
        useHref={basePath || trailingSlash ? nextHref(basePath, trailingSlash) : undefined}
      >
        <LinkContext value={links}>{children}</LinkContext>
      </RouterProvider>
    </GuardProvider>
  );
}
