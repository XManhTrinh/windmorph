import type { Metadata } from 'next';
import { CodeBlock } from '@windmorph/react-pro';
import { highlightSource } from '../../../lib/highlight';
import { guideMetadata } from '../../../lib/site-metadata';
import { InlineCode } from '../../../components/inline-code';

export const metadata: Metadata = guideMetadata('/nextjs');

const APP_ROUTER_SNIPPET = `// app/layout.tsx (App Router — cookie, no-flash path)
import { LocaleProvider, ThemeProvider } from '@windmorph/react';
import { NextRouterProvider, getThemeFromCookies, themeAttributes } from '@windmorph/react/next';
import { Roboto_Flex } from 'next/font/google';
import { cookies } from 'next/headers';
import type { CSSProperties } from 'react';

const robotoFlex = Roboto_Flex({
  subsets: ['latin'],
  axes: ['wdth', 'opsz', 'GRAD'],
  variable: '--md-ref-typeface-brand',
  display: 'swap',
});

export default async function RootLayout({ children }) {
  const theme = getThemeFromCookies(await cookies());
  return (
    <html lang="en" {...themeAttributes(theme)} className={robotoFlex.variable}>
      <body style={{ '--md-ref-typeface-plain': 'var(--md-ref-typeface-brand)' } as CSSProperties}>
        <NextRouterProvider>
          <ThemeProvider
            defaultTheme={theme.theme}
            defaultMode={theme.mode}
            defaultContrast={theme.contrast}
            defaultMotion={theme.motion}
            defaultDensity={theme.density}
          >
            <LocaleProvider locale="en-US">{children}</LocaleProvider>
          </ThemeProvider>
        </NextRouterProvider>
      </body>
    </html>
  );
}`;

const DOCUMENT_SNIPPET = `// pages/_document.tsx (Pages Router — ThemeScript, no-flash path)
import { ThemeScript } from '@windmorph/react';
import { Head, Html, Main, NextScript } from 'next/document';

export default function Document() {
  return (
    <Html lang="en" suppressHydrationWarning>
      <Head>
        <ThemeScript />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}`;

const LINKS_SNIPPET = `import { Button, Card } from '@windmorph/react';
import Link from 'next/link';

// The main way: the button is Next's link, with every option it has.
<Button render={<Link href="/trips" prefetch={false} replace />}>Trips</Button>;

// The short form: drawn by next/link with its defaults.
<Button href="/trips">Trips</Button>;

// Content that isn't pressable itself goes inside the link.
<Link href="/trips/kyoto">
  <Card>Kyoto</Card>
</Link>;`;

const APP_LINK_SNIPPET = `// app/app-link.tsx
'use client';
import Link from 'next/link';
import type { ComponentProps } from 'react';

export function AppLink(props: ComponentProps<typeof Link>) {
  return <Link prefetch={false} {...props} />;
}

// app/layout.tsx
// <NextRouterProvider link={AppLink}>{children}</NextRouterProvider>`;

const GUARD_SNIPPET = `'use client';
import { Button, Dialog, DialogActions, DialogTitle } from '@windmorph/react';
import { useNavigationGuard } from '@windmorph/react/next';
import { useState } from 'react';

export function UnsavedChanges({ dirty }: { dirty: boolean }) {
  const [leaving, setLeaving] = useState<(() => void) | null>(null);
  useNavigationGuard({ when: dirty, onAttempt: (proceed) => setLeaving(() => proceed) });
  return (
    <Dialog open={leaving !== null} onOpenChange={(open) => !open && setLeaving(null)} role="alertdialog">
      <DialogTitle>Discard your changes?</DialogTitle>
      <DialogActions>
        <Button variant="text" onPress={() => setLeaving(null)}>Keep editing</Button>
        <Button variant="text" onPress={() => { setLeaving(null); leaving?.(); }}>Discard</Button>
      </DialogActions>
    </Dialog>
  );
}`;

const APP_SNIPPET = `// pages/_app.tsx
import { ThemeProvider } from '@windmorph/react';
import { NextRouterProvider } from '@windmorph/react/next';
import Link from 'next/link';

export default function App({ Component, pageProps }) {
  return (
    <NextRouterProvider link={Link}>
      <ThemeProvider>
        <Component {...pageProps} />
      </ThemeProvider>
    </NextRouterProvider>
  );
}`;

export default async function NextjsPage() {
  const [appRouterHtml, documentHtml, appHtml, guardHtml, linksHtml, appLinkHtml] =
    await Promise.all([
      highlightSource(APP_ROUTER_SNIPPET, 'tsx'),
      highlightSource(DOCUMENT_SNIPPET, 'tsx'),
      highlightSource(APP_SNIPPET, 'tsx'),
      highlightSource(GUARD_SNIPPET, 'tsx'),
      highlightSource(LINKS_SNIPPET, 'tsx'),
      highlightSource(APP_LINK_SNIPPET, 'tsx'),
    ]);

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-10">
      <header className="flex flex-col gap-3">
        <h1 className="text-headline-large text-on-surface">Next.js</h1>
        <p className="text-body-large text-on-surface-variant">
          Works with Next.js 15.3 and later, App Router (primary) and Pages Router, on Turbopack or
          webpack. The library ships compiled ESM, so no <InlineCode>transpilePackages</InlineCode>{' '}
          is needed.
        </p>
      </header>

      <section className="flex flex-col gap-4">
        <h2 id="the-next-export-surface" className="text-headline-small text-on-surface">
          The /next export surface
        </h2>
        <p className="text-body-large text-on-surface-variant">
          <InlineCode>@windmorph/react/next</InlineCode> exports{' '}
          <InlineCode>getThemeFromCookies</InlineCode> (with <InlineCode>CookieReader</InlineCode>{' '}
          and <InlineCode>GetThemeFromCookiesOptions</InlineCode>),{' '}
          <InlineCode>NextRouterProvider</InlineCode> (with{' '}
          <InlineCode>NextRouterProviderProps</InlineCode>),{' '}
          <InlineCode>useNavigationGuard</InlineCode> and{' '}
          <InlineCode>useGuardedNavigate</InlineCode> (with{' '}
          <InlineCode>NavigationAttempt</InlineCode>,{' '}
          <InlineCode>NavigationGuardOptions</InlineCode> and{' '}
          <InlineCode>NavigateOptions</InlineCode>), and re-exports{' '}
          <InlineCode>themeAttributes</InlineCode> and the <InlineCode>ThemeState</InlineCode> type.
          Note: <InlineCode>ThemeScript</InlineCode> is not here — it comes from{' '}
          <InlineCode>@windmorph/react</InlineCode>.
        </p>
      </section>

      <section className="flex flex-col gap-4">
        <h2 id="links" className="text-headline-small text-on-surface">
          Links
        </h2>
        <p className="text-body-large text-on-surface-variant">
          Links are Next.js&apos;s own <InlineCode>next/link</InlineCode>; the library adds the
          look, the press states and the focus ring. Give a component the link itself in{' '}
          <InlineCode>render</InlineCode>, with any option the installed Next.js has (
          <InlineCode>prefetch</InlineCode>, <InlineCode>replace</InlineCode>,{' '}
          <InlineCode>scroll</InlineCode>, <InlineCode>transitionTypes</InlineCode>,{' '}
          <InlineCode>onNavigate</InlineCode>, an object <InlineCode>href</InlineCode>, typed
          routes), and <InlineCode>useLinkStatus</InlineCode> works in its content.{' '}
          <InlineCode>href</InlineCode> is the short form: inside{' '}
          <InlineCode>NextRouterProvider</InlineCode>, <InlineCode>next/link</InlineCode> draws it
          with its defaults. A component takes one of the two.
        </p>
        <CodeBlock code={LINKS_SNIPPET} html={linksHtml} lang="tsx" title="links.tsx" />
        <p className="text-body-large text-on-surface-variant">
          Don&apos;t put a <InlineCode>Button</InlineCode> or a pressable{' '}
          <InlineCode>Card</InlineCode> inside a <InlineCode>Link</InlineCode>: HTML doesn&apos;t
          allow a control inside a link. Use <InlineCode>render</InlineCode>.
        </p>
        <h3 id="prefetching" className="text-title-large text-on-surface">
          Prefetching
        </h3>
        <p className="text-body-large text-on-surface-variant">
          Links prefetch as <InlineCode>next/link</InlineCode> does: in production, when they scroll
          into view. On a long list that is a request for every row, so give those links{' '}
          <InlineCode>{'prefetch={false}'}</InlineCode> in <InlineCode>render</InlineCode>. To
          change the default of every <InlineCode>href</InlineCode>, pass your own link to{' '}
          <InlineCode>NextRouterProvider</InlineCode> as <InlineCode>link</InlineCode>: a Client
          Component, also the place to add a locale.
        </p>
        <CodeBlock code={APP_LINK_SNIPPET} html={appLinkHtml} lang="tsx" title="app-link.tsx" />
        <p className="text-body-large text-on-surface-variant">
          An address that changes something, such as signing out, should be a button that sends a
          request, never a link: Next.js may ask for it as soon as it is on the screen. An{' '}
          <InlineCode>href</InlineCode> with <InlineCode>download</InlineCode> is a plain link, so a
          file is asked for only when someone wants it. Give any other address that isn&apos;t a
          page, such as a route handler&apos;s, as{' '}
          <InlineCode>{'render={<a href="/api/report" />}'}</InlineCode> or with{' '}
          <InlineCode>{'prefetch={false}'}</InlineCode>.
        </p>
        <h3 id="where-links-differ" className="text-title-large text-on-surface">
          Where links differ from next/link
        </h3>
        <ul className="list-disc ps-6 text-body-large text-on-surface-variant">
          <li>
            The rows of a <InlineCode>List</InlineCode> with <InlineCode>onAction</InlineCode>, a
            selection, reordering or nested items can&apos;t be links. They take{' '}
            <InlineCode>href</InlineCode>, open it through the router and don&apos;t prefetch;{' '}
            <InlineCode>render</InlineCode> throws there. The same goes for the rows of Windmorph
            Pro&apos;s data table and tree.
          </li>
          <li>
            A plain <InlineCode>{'<a>'}</InlineCode> in <InlineCode>render</InlineCode> is the
            browser&apos;s to follow: it loads the whole page, and{' '}
            <InlineCode>useNavigationGuard</InlineCode> can ask only with the browser&apos;s own
            question, as when the tab is closed.
          </li>
          <li>
            A disabled link is an <InlineCode>&lt;a&gt;</InlineCode> without an address, so it
            neither opens nor prefetches. It is another element than{' '}
            <InlineCode>next/link</InlineCode>&apos;s, so what is inside starts afresh (a video, a
            component&apos;s state): for a wait use <InlineCode>pending</InlineCode> where the
            component has it, which keeps the element.
          </li>
          <li>
            In the Pages Router, pass <InlineCode>next/link</InlineCode> to the provider (
            <InlineCode>{'link={Link}'}</InlineCode>, below). Without it{' '}
            <InlineCode>href</InlineCode> opens through the router and doesn&apos;t prefetch.{' '}
            <InlineCode>render</InlineCode> needs neither.
          </li>
          <li>
            <InlineCode>basePath</InlineCode> and <InlineCode>trailingSlash</InlineCode> on{' '}
            <InlineCode>NextRouterProvider</InlineCode> are for links{' '}
            <InlineCode>next/link</InlineCode> doesn&apos;t draw (those rows, and React Aria links
            of your own). Next.js writes both on its own links.
          </li>
          <li>
            An app that nests its own React Aria <InlineCode>RouterProvider</InlineCode>, to add a
            locale for example, keeps it for those rows and passes <InlineCode>link</InlineCode> for
            the links.
          </li>
          <li>
            <InlineCode>legacyBehavior</InlineCode> and <InlineCode>passHref</InlineCode>, which
            Next.js has deprecated, don&apos;t work in <InlineCode>render</InlineCode>. Your own
            link component must pass on the props and the ref it is given. Where it draws a plain{' '}
            <InlineCode>{'<a>'}</InlineCode> instead, for another site say, take{' '}
            <InlineCode>onNavigate</InlineCode> out, or React warns about it.
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-4">
        <h2 id="app-router-cookie-no-flash" className="text-headline-small text-on-surface">
          App Router (cookie, no flash)
        </h2>
        <p className="text-body-large text-on-surface-variant">
          With a server you can read the theme cookie and render the right{' '}
          <InlineCode>data-*</InlineCode> attributes on <InlineCode>&lt;html&gt;</InlineCode> before
          any JS runs, so there is no theme flash. The async root layout reads{' '}
          <InlineCode>getThemeFromCookies(await cookies())</InlineCode>, spreads{' '}
          <InlineCode>themeAttributes(theme)</InlineCode>, loads Roboto Flex, and wraps children in{' '}
          <InlineCode>NextRouterProvider</InlineCode> and <InlineCode>ThemeProvider</InlineCode>.
        </p>
        <p className="text-body-large text-on-surface-variant">
          Pass every value to <InlineCode>ThemeProvider</InlineCode> as its{' '}
          <InlineCode>default*</InlineCode> prop, density included. A value the server leaves out is
          applied right after hydration instead, and React renders any Suspense boundary still
          streaming (a <InlineCode>loading.tsx</InlineCode> page) on the client, dropping its server
          HTML. In development, <InlineCode>ThemeProvider</InlineCode> warns when that happens and
          names the values.
        </p>
        <p className="text-body-large text-on-surface-variant">
          <InlineCode>LocaleProvider</InlineCode> takes the language the page is written in. The
          server has no browser to ask, so without it a date or time field is rendered in{' '}
          <InlineCode>en-US</InlineCode> and changes to the browser&apos;s language after hydration.
          With it the server and the browser write dates, times and numbers the same way, in the
          page&apos;s language. On a site with several languages, pass the route&apos;s.
        </p>
        <CodeBlock
          code={APP_ROUTER_SNIPPET}
          html={appRouterHtml}
          lang="tsx"
          title="app/layout.tsx"
        />
      </section>

      <section className="flex flex-col gap-4">
        <h2 id="pages-router-script-no-flash" className="text-headline-small text-on-surface">
          Pages Router (script, no flash)
        </h2>
        <p className="text-body-large text-on-surface-variant">
          Render <InlineCode>ThemeScript</InlineCode> from <InlineCode>@windmorph/react</InlineCode>{' '}
          inside <InlineCode>&lt;Head&gt;</InlineCode> with{' '}
          <InlineCode>suppressHydrationWarning</InlineCode> on <InlineCode>&lt;Html&gt;</InlineCode>
          , then wrap the app in <InlineCode>ThemeProvider</InlineCode>.
        </p>
        <CodeBlock
          code={DOCUMENT_SNIPPET}
          html={documentHtml}
          lang="tsx"
          title="pages/_document.tsx"
        />
        <CodeBlock code={APP_SNIPPET} html={appHtml} lang="tsx" title="pages/_app.tsx" />
      </section>

      <section className="flex flex-col gap-4">
        <h2 id="server-and-client-boundaries" className="text-headline-small text-on-surface">
          Server &amp; client boundaries
        </h2>
        <ul className="list-disc ps-6 text-body-large text-on-surface-variant">
          <li>
            Every export of <InlineCode>@windmorph/react</InlineCode>,{' '}
            <InlineCode>/primitives</InlineCode> and <InlineCode>/next</InlineCode> can be imported
            into a Server Component (checked 2026-10-13: a test page imports them all into one and
            renders it under <InlineCode>next start</InlineCode> and{' '}
            <InlineCode>next dev</InlineCode>). Interactive component files ship with{' '}
            <InlineCode>&quot;use client&quot;</InlineCode>, so a Server Component renders them as
            client components.
          </li>
          <li>
            Every function, class and constant runs on the server: <InlineCode>cn</InlineCode>,{' '}
            <InlineCode>tv</InlineCode>, <InlineCode>createTheme</InlineCode>, the theme state
            helpers (<InlineCode>getThemeFromCookies</InlineCode>,{' '}
            <InlineCode>themeAttributes</InlineCode>, <InlineCode>getThemeScriptSource</InlineCode>,
            …), the tokens, <InlineCode>getM3Spring</InlineCode>, every{' '}
            <InlineCode>*Styles</InlineCode> recipe, <InlineCode>SnackbarHostState</InlineCode> and
            the shape library. Hooks (<InlineCode>use*</InlineCode>) run only in client components.
          </li>
          <li>
            Pass only serialisable props from a Server Component: text, numbers, plain objects and
            elements such as icons. Event handlers, render functions and class instances (a{' '}
            <InlineCode>SnackbarHostState</InlineCode>,{' '}
            <InlineCode>@internationalized/date</InlineCode> values) can&apos;t cross to the client,
            so render a component that needs one (such as <InlineCode>SnackbarHost</InlineCode>)
            from a client component. Contexts such as <InlineCode>ButtonContext</InlineCode> render
            as providers from a Server Component.
          </li>
          <li>
            No <InlineCode>window</InlineCode> or <InlineCode>document</InlineCode> access at module
            load; overlays portal only on the client.
          </li>
          <li>
            Build the items of a <InlineCode>Menu</InlineCode>, <InlineCode>Select</InlineCode>,{' '}
            <InlineCode>Autocomplete</InlineCode>, <InlineCode>Tabs</InlineCode> or interactive{' '}
            <InlineCode>List</InlineCode> (<InlineCode>MenuItem</InlineCode>,{' '}
            <InlineCode>MenuGroup</InlineCode>, <InlineCode>SelectItem</InlineCode>,{' '}
            <InlineCode>Tab</InlineCode>, <InlineCode>ListItem</InlineCode>, …) in a client
            component, including a menu passed to <InlineCode>SplitButton</InlineCode>. React Aria
            reads each item&apos;s element type, and items created in a Server Component arrive as
            client references it can&apos;t read. In development the library throws an error saying
            so. A static <InlineCode>List</InlineCode> (no <InlineCode>onAction</InlineCode>,
            selection or nested items) takes its <InlineCode>ListItem</InlineCode> and{' '}
            <InlineCode>ListSection</InlineCode> elements from a Server Component.
          </li>
          <li>
            A link in <InlineCode>render</InlineCode> can come from a Server Component, so a page
            can give a <InlineCode>Button</InlineCode> its <InlineCode>next/link</InlineCode>{' '}
            without becoming a Client Component.
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-4">
        <h2 id="leaving-with-unsaved-changes" className="text-headline-small text-on-surface">
          Leaving with unsaved changes
        </h2>
        <p className="text-body-large text-on-surface-variant">
          <InlineCode>useNavigationGuard</InlineCode> asks before a page with unsaved changes is
          left. While <InlineCode>when</InlineCode> is true, library links inside{' '}
          <InlineCode>NextRouterProvider</InlineCode>, given by <InlineCode>href</InlineCode> or{' '}
          <InlineCode>render</InlineCode>, call <InlineCode>onAttempt</InlineCode> instead of
          navigating: show your own confirm dialog and call <InlineCode>proceed()</InlineCode> if
          the person leaves. Reloading or closing the tab shows the browser&apos;s own prompt. For
          navigation in code, use <InlineCode>useGuardedNavigate()</InlineCode> instead of{' '}
          <InlineCode>router.push</InlineCode>; it takes the router&apos;s options and{' '}
          <InlineCode>replace</InlineCode>. A <InlineCode>next/link</InlineCode> of your own outside
          a library component isn&apos;t covered, nor are the browser&apos;s Back and Forward
          buttons, which the App Router gives no way to stop. If the link has left the page by the
          time the person chooses to leave (it was in a dialog that closed), its address opens
          without the link&apos;s own options.
        </p>
        <CodeBlock code={GUARD_SNIPPET} html={guardHtml} lang="tsx" title="unsaved-changes.tsx" />
      </section>

      <section className="flex flex-col gap-4">
        <h2 id="static-export-this-site" className="text-headline-small text-on-surface">
          Static export (this site)
        </h2>
        <p className="text-body-large text-on-surface-variant">
          This documentation site uses <InlineCode>output: &apos;export&apos;</InlineCode>, so there
          is no server to read cookies. It therefore uses the script path (the{' '}
          <InlineCode>ThemeScript</InlineCode> source from{' '}
          <InlineCode>getThemeScriptSource</InlineCode>, in the root layout’s{' '}
          <InlineCode>&lt;head&gt;</InlineCode>) rather than the cookie path the Next.js playground
          app uses. Pick the cookie path when you have a server, and the script path for static or
          exported sites.
        </p>
      </section>
    </article>
  );
}
