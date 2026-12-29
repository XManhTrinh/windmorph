'use client';

import {
  IconButton,
  NavigationBar,
  NavigationBarItem,
  SearchAppBar,
  TopAppBar,
} from '@windmorph/react';
import { SkipLink } from '@windmorph/react-pro';
import { usePathname } from 'next/navigation';
import {
  ViewTransition,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { HomeIcon, MenuBookIcon, MenuIcon, WidgetsIcon } from '../../components/icons';
import { DocsRail, currentDestination } from '../../components/nav/docs-rail';
import { Footer } from '../../components/footer';
import { PageOutline } from '../../components/page-outline';
import { usePlaceholderLinks } from '../../components/placeholder-links';
import { DocsSearch } from './docs-search';
import {
  ColorModeButton,
  DisplaySettingsButton,
  DisplaySettingsProvider,
} from './display-settings';
import { SiteSnackbarProvider } from '../../components/site-snackbar';

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * The page a path belongs to, for the page transition: a component page's tabs
 * (`/components/button/api`) are one page, so only a move to another page transitions.
 */
function pageKey(pathname: string): string {
  const component = /^\/components\/[^/]+/.exec(pathname);
  return component ? component[0] : pathname;
}

/** The three compact bottom-bar destinations, defined independently of `DOCS_SECTIONS`. */
const BOTTOM_DESTINATIONS: { href: string; label: string; icon: ReactElement }[] = [
  { href: '/', label: 'Home', icon: <HomeIcon /> },
  { href: '/components', label: 'Components', icon: <WidgetsIcon /> },
  { href: '/getting-started', label: 'Guides', icon: <MenuBookIcon /> },
];

/**
 * Moving the page's start edge when a pinned column goes away. Arriving at a pinned page it
 * jumps: the column is usually already open from the hover, and the top bar, which paints above
 * it during a page change, would slide across it. Leaving, it eases without a spring's
 * overshoot, which would carry the pane's corner under the rail.
 */
const SLIDE_MARGIN =
  'transition-[margin-inline-start] duration-[var(--md-sys-motion-spring-spatial-fast-duration)] ease-[var(--md-sys-motion-spring-effects-default-easing)] motion-reduce:transition-none';
const SLIDE_FRAME =
  'transition-[inset-inline-start] duration-[var(--md-sys-motion-spring-spatial-fast-duration)] ease-[var(--md-sys-motion-spring-effects-default-easing)] motion-reduce:transition-none';

/**
 * The documentation shell: a skip link, a left navigation rail with Guides and component-group
 * flyouts and a top app bar with the search (medium+); a compact `SearchAppBar` with a modal
 * drawer and a three-destination bottom `NavigationBar`. Both bars have a light / dark
 * button beside the search. It holds the one display-settings
 * sheet and the site snackbar, and puts the "On this page" outline beside guides and
 * component pages. Every element is a Windmorph component or site-owned nav markup;
 * active-route state comes from `usePathname()`.
 */
export function DocsShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [navOpen, setNavOpen] = useState(false);
  usePlaceholderLinks();
  // On a guide or component page the panel is pinned in the layout, so the content column
  // is inset past BOTH the rail (96px) and the panel (272px); elsewhere just past the rail.
  const pinnedPanel = currentDestination(pathname) !== null;
  // Guides and component pages list their sections; the home page and the index don't.
  const withOutline =
    pathname !== '/' && pathname !== '/components' && !pathname.startsWith('/blocks');

  // Arriving at a page with a pinned column, the last page would paint over the column, which
  // is already open from the hover. A rule in globals.css drops it (see page transitions).
  const wasPinned = useRef(pinnedPanel);
  useLayoutEffect(() => {
    document.documentElement.toggleAttribute(
      'data-column-opened',
      pinnedPanel && !wasPinned.current,
    );
    wasPinned.current = pinnedPanel;
  }, [pathname, pinnedPanel]);

  // A block's preview is the whole window, inside the iframe on its page.
  if (pathname.startsWith('/blocks-preview')) return children;

  return (
    <DisplaySettingsProvider>
      <SiteSnackbarProvider>
        <div className="min-h-dvh bg-surface text-on-surface medium:bg-surface-container">
          <SkipLink target="main-content">Skip to content</SkipLink>

          {/* The fixed rail from 600px wide, and the phone's modal drawer below it. */}
          <DocsRail settings={<DisplaySettingsButton />} open={navOpen} onOpenChange={setNavOpen} />

          {/* The rail is fixed; the content column is inset past the rail (and the pinned panel),
          transitioning the inline-start margin as the pinned drawer pushes content. */}
          <div
            className={`flex min-h-dvh min-w-0 flex-col medium:pb-4 ${
              pinnedPanel ? 'medium:ms-[376px]' : `medium:ms-24 ${SLIDE_MARGIN}`
            }`}
          >
            {/* Medium and wider: the search (guides and settings live in the rail). */}
            <TopAppBar
              variant="small"
              // M3: an opaque `surface` bar that turns `surface-container` once content scrolls
              // under it. (A translucent, blurred bar flashed as dark content passed beneath.)
              scrollBehavior="pinned"
              // One colour at every scroll position, so its fade would only lag behind a theme change.
              className="site-top-bar sticky top-0 z-20 hidden bg-surface-container [transition-property:none] medium:flex"
              classNames={{ actions: 'min-w-0 pe-4' }}
              // The page names itself in its h1; the bar only anchors the search at the end.
              title={null}
              actions={
                <>
                  <DocsSearch
                    view="docked"
                    // 48px (M3's minimum touch target) in the 64px bar; M3's 360px minimum
                    // width, narrowing only when the window leaves less room.
                    className="h-12 w-[360px] min-w-0 max-w-full shrink large:w-[480px]"
                  />
                  <ColorModeButton />
                </>
              }
            />
            {/* Compact: the search fills the bar between the drawer button and the settings. */}
            <SearchAppBar
              scrollBehavior="pinned"
              className="site-top-bar sticky top-0 z-20 medium:hidden"
              navigationIcon={
                <IconButton
                  icon={<MenuIcon />}
                  aria-label="Open navigation"
                  onPress={() => setNavOpen(true)}
                />
              }
              actions={
                <>
                  <ColorModeButton />
                  <DisplaySettingsButton />
                </>
              }
            >
              <DocsSearch view="full-screen" />
            </SearchAppBar>
            {/* The page keeps the gap at its end; the top bar runs to the window's edge. */}
            <div className="flex min-w-0 flex-1 flex-col bg-surface medium:me-4">
              <main id="main-content" className="isolate min-w-0 flex-1 p-6 pb-28 medium:pb-6">
                {/*
                 * Moving to another page runs M3's shared-axis (Y) transition (see globals.css).
                 * It is keyed on the page, not the URL, so a query change (the playground's
                 * state) or a component tab change never transitions the whole page.
                 */}
                <ViewTransition
                  key={pageKey(pathname)}
                  enter="page-axis"
                  exit="page-axis"
                  default="none"
                >
                  {withOutline ? (
                    // The outline column is always reserved on large windows, so the content
                    // column sits in the same place whether or not the page lists its sections,
                    // and while a slow browser has painted the page only as far as the content.
                    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 large:grid-cols-[minmax(0,1fr)_--spacing(52)]">
                      <div data-docs-content className="min-w-0">
                        {children}
                      </div>
                      <PageOutline />
                    </div>
                  ) : (
                    <div data-docs-content>{children}</div>
                  )}
                </ViewTransition>
              </main>
              <Footer />
            </div>
            {/* The page as a rounded pane on the rail's surface, its corners staying put while the
                window scrolls. The ring only has to reach the window's edges: this has its own layer
                in a page transition, and a far larger shadow makes the browser drop frames. */}
            <div
              aria-hidden="true"
              className={`pointer-events-none fixed top-16 bottom-4 end-4 z-10 hidden rounded-corner-large shadow-[0_0_0_16px_var(--md-sys-color-surface-container)] medium:block ${
                pinnedPanel ? 'medium:start-[376px]' : `medium:start-24 ${SLIDE_FRAME}`
              }`}
            />
          </div>

          <NavigationBar
            aria-label="Primary"
            className="site-bottom-bar fixed inset-x-0 bottom-0 z-20 medium:hidden"
          >
            {BOTTOM_DESTINATIONS.map((destination) => (
              <NavigationBarItem
                key={destination.href}
                href={destination.href}
                icon={destination.icon}
                current={
                  destination.href === '/'
                    ? pathname === '/'
                    : destination.label === 'Guides'
                      ? currentDestination(pathname) === 'guides'
                      : isActive(pathname, destination.href)
                }
              >
                {destination.label}
              </NavigationBarItem>
            ))}
          </NavigationBar>
        </div>
      </SiteSnackbarProvider>
    </DisplaySettingsProvider>
  );
}
