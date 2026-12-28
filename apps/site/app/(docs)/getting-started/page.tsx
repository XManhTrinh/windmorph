import type { Metadata } from 'next';
import { CodeBlock } from '@windmorph/react-pro';
import { highlightSource } from '../../../lib/highlight';
import { guideMetadata } from '../../../lib/site-metadata';
import { InstallCommand } from '../../../components/install-command';
import { InlineCode } from '../../../components/inline-code';
import { GuideApiReference } from '../guide-api';
import { IntentLink } from '../../../components/intent-link';

export const metadata: Metadata = guideMetadata('/getting-started');

const CSS_SNIPPET = `@import 'tailwindcss';
@import '@windmorph/react/styles.css';
@source '../node_modules/@windmorph/react';`;

const COMPILED_CSS_SNIPPET = `/* No Tailwind? Import the precompiled stylesheet instead. */
import '@windmorph/react/styles.compiled.css';`;

const PROVIDER_SNIPPET = `import { LocaleProvider, ThemeProvider } from '@windmorph/react';

export function App({ children }) {
  return (
    <ThemeProvider defaultTheme="baseline">
      <LocaleProvider locale="en-US">{children}</LocaleProvider>
    </ThemeProvider>
  );
}`;

const FONT_SNIPPET = `// app/layout.tsx
import type { CSSProperties } from 'react';
import { Roboto_Flex } from 'next/font/google';

const robotoFlex = Roboto_Flex({
  subsets: ['latin'],
  axes: ['wdth', 'opsz', 'GRAD'],
  variable: '--md-ref-typeface-brand',
  display: 'swap',
});

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={robotoFlex.variable}>
      <body style={{ '--md-ref-typeface-plain': 'var(--md-ref-typeface-brand)' } as CSSProperties}>
        {children}
      </body>
    </html>
  );
}`;

const ICON_SNIPPET = `import { Button } from '@windmorph/react';

// Material Symbols SVGs are passed as React elements; fill="currentColor" makes them
// inherit the component's colour role. No icon font is bundled.
const SearchIcon = (
  <svg viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
    <path d="M784-120 532-372q-30 24-69 38t-83 14q-109 0-184.5-75.5T120-580q0-109 75.5-184.5T380-840q109 0 184.5 75.5T640-580q0 44-14 83t-38 69l252 252-56 56ZM380-400q75 0 127.5-52.5T560-580q0-75-52.5-127.5T380-760q-75 0-127.5 52.5T200-580q0 75 52.5 127.5T380-400Z" />
  </svg>
);

<Button leadingIcon={SearchIcon}>Search</Button>;`;

const ROUTER_SNIPPET = `// React Router. Its link takes "to", so a small adapter gives it "href".
// Install react-aria too, which the library already uses.
import { LinkProvider } from '@windmorph/react';
import { RouterProvider } from 'react-aria';
import { Link, useHref, useNavigate } from 'react-router';

const RouterLink = ({ href, ...props }) => <Link to={href} {...props} />;

// Full URLs, mail and phone addresses stay as they are; the router's would put them under the page.
function useAddress(href) {
  const inApp = useHref(href);
  return /^([a-z][a-z\\d+.-]*:|\\/\\/)/i.test(href) ? href : inApp;
}

function Providers({ children }) {
  const navigate = useNavigate();
  return (
    <RouterProvider navigate={navigate} useHref={useAddress}>
      <LinkProvider component={RouterLink}>{children}</LinkProvider>
    </RouterProvider>
  );
}

// The link itself, with its own options:
// <Button render={<Link to="/pricing" replace />}>Pricing</Button>
// Or the short form:
// <Button href="/pricing">Pricing</Button>`;

const NEXT_ROUTER_SNIPPET = `// Next.js: links are next/link.
import { NextRouterProvider } from '@windmorph/react/next';

<NextRouterProvider>{children}</NextRouterProvider>;`;

const VITE_SNIPPET = `// vite.config.ts — silence Vite 8's harmless "use client" warnings.
export default defineConfig({
  build: {
    rolldownOptions: {
      onLog(level, log, handler) {
        if (log.code !== 'MODULE_LEVEL_DIRECTIVE') handler(level, log);
      },
    },
  },
});`;

export default async function GettingStartedPage() {
  const [
    cssHtml,
    compiledHtml,
    providerHtml,
    fontHtml,
    iconHtml,
    routerHtml,
    nextRouterHtml,
    viteHtml,
  ] = await Promise.all([
    highlightSource(CSS_SNIPPET, 'css'),
    highlightSource(COMPILED_CSS_SNIPPET, 'ts'),
    highlightSource(PROVIDER_SNIPPET, 'tsx'),
    highlightSource(FONT_SNIPPET, 'tsx'),
    highlightSource(ICON_SNIPPET, 'tsx'),
    highlightSource(ROUTER_SNIPPET, 'tsx'),
    highlightSource(NEXT_ROUTER_SNIPPET, 'tsx'),
    highlightSource(VITE_SNIPPET, 'ts'),
  ]);

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-10">
      <header className="flex flex-col gap-3">
        <h1 className="text-headline-large text-on-surface">Getting started</h1>
        <p className="text-body-large text-on-surface-variant">
          @windmorph/react is a React component library implementing Material Design 3 Expressive,
          built on React Aria, Tailwind CSS v4 and Motion. This guide installs the package, wires up
          the stylesheet and fonts, and shows how icons and links work.
        </p>
      </header>

      <section className="flex flex-col gap-4">
        <h2 id="install" className="text-headline-small text-on-surface">
          Install
        </h2>
        <p className="text-body-large text-on-surface-variant">
          Install the package together with <InlineCode>motion</InlineCode>, which is a peer
          dependency used by the animated components.
        </p>
        <InstallCommand packages="@windmorph/react motion" />
      </section>

      <section className="flex flex-col gap-4">
        <h2 id="browser-support" className="text-headline-small text-on-surface">
          Browser support
        </h2>
        <p className="text-body-large text-on-surface-variant">
          Chrome and Edge 113+, Safari 17.5+ and Firefox 129+. Everything is tested in Chromium, the
          engine of Chrome and Edge; text direction and closing an overlay with Back are tested in
          Safari&apos;s and Firefox&apos;s engines too, with full testing still to come. Chrome and
          Edge before 117 skip some entry animations (<InlineCode>@starting-style</InlineCode>).
        </p>
      </section>

      <section className="flex flex-col gap-4">
        <h2 id="add-the-stylesheet" className="text-headline-small text-on-surface">
          Add the stylesheet
        </h2>
        <p className="text-body-large text-on-surface-variant">
          In a Tailwind v4 project (Vite or Next.js), import Tailwind and the library tokens into
          your CSS entry. The <InlineCode>@source</InlineCode> line tells Tailwind to scan the
          compiled library so it generates the utility classes the components use. The library’s own
          stylesheet does the same with <InlineCode>@source &apos;../&apos;</InlineCode>.
        </p>
        <CodeBlock code={CSS_SNIPPET} html={cssHtml} lang="css" title="globals.css" />
        <p className="text-body-large text-on-surface-variant">
          Not using Tailwind? Import the precompiled stylesheet instead and skip the Tailwind setup.
        </p>
        <CodeBlock
          code={COMPILED_CSS_SNIPPET}
          html={compiledHtml}
          lang="ts"
          title="Without Tailwind"
        />
      </section>

      <section className="flex flex-col gap-4">
        <h2 id="wrap-your-app" className="text-headline-small text-on-surface">
          Wrap your app
        </h2>
        <p className="text-body-large text-on-surface-variant">
          Wrap the tree in <InlineCode>ThemeProvider</InlineCode>. It provides the colour theme,
          mode, contrast level and motion scheme, and remembers the selection between visits.
        </p>
        <p className="text-body-large text-on-surface-variant">
          <InlineCode>LocaleProvider</InlineCode> takes the language your pages are written in, so
          date and time fields write dates, times and numbers that way. Without it they follow the
          browser&apos;s language, which may not be the page&apos;s. The words the components say
          are set separately, with a{' '}
          <IntentLink className="text-primary underline" href="/api-conventions#words">
            LabelsProvider
          </IntentLink>
          .
        </p>
        <CodeBlock code={PROVIDER_SNIPPET} html={providerHtml} lang="tsx" title="App.tsx" />
      </section>

      <section className="flex flex-col gap-4">
        <h2 id="load-the-font" className="text-headline-small text-on-surface">
          Load the font
        </h2>
        <p className="text-body-large text-on-surface-variant">
          Fonts are not bundled. Load{' '}
          <a
            className="text-primary underline"
            href="https://fonts.google.com/specimen/Roboto+Flex"
          >
            Roboto Flex
          </a>{' '}
          with <InlineCode>next/font</InlineCode> (or Google Fonts) and map it to the brand typeface
          variable. Without it, the type falls back to Roboto if the device has it, then the system
          UI font. The <InlineCode>--md-ref-typeface-plain</InlineCode> variable points at the brand
          variable so body text picks it up too.
        </p>
        <CodeBlock code={FONT_SNIPPET} html={fontHtml} lang="tsx" title="app/layout.tsx" />
        <p className="text-body-large text-on-surface-variant">
          The type scale is in rem, defined at the browser&apos;s default 16px root, so text follows
          each reader&apos;s font-size setting while layout stays in px. Leave the root font size
          alone: don&apos;t set <InlineCode>font-size</InlineCode> on <InlineCode>html</InlineCode>{' '}
          (a <InlineCode>62.5%</InlineCode> root shrinks every type role, and a px root ignores the
          reader&apos;s setting).
        </p>
      </section>

      <section className="flex flex-col gap-4">
        <h2 id="icons" className="text-headline-small text-on-surface">
          Icons
        </h2>
        <p className="text-body-large text-on-surface-variant">
          Icons are plain Material Symbols SVGs passed as React elements to props like{' '}
          <InlineCode>icon</InlineCode> or <InlineCode>leadingIcon</InlineCode>. Using{' '}
          <InlineCode>fill=&quot;currentColor&quot;</InlineCode> lets each icon inherit the colour
          role of the component it sits in. There is no icon font.
        </p>
        <CodeBlock code={ICON_SNIPPET} html={iconHtml} lang="tsx" title="icon.tsx" />
      </section>

      <section className="flex flex-col gap-4">
        <h2 id="links-and-routing" className="text-headline-small text-on-surface">
          Links &amp; routing
        </h2>
        <p className="text-body-large text-on-surface-variant">
          A component becomes a link in one of two ways. <InlineCode>render</InlineCode> takes your
          router&apos;s own link, with all of its options, and the component adds its look and press
          states. <InlineCode>href</InlineCode> is the short form, drawn by the link you give{' '}
          <InlineCode>LinkProvider</InlineCode>. That component is given{' '}
          <InlineCode>href</InlineCode>, so a router whose link takes <InlineCode>to</InlineCode>{' '}
          needs a small adapter, as below. Where the router&apos;s <InlineCode>to</InlineCode> is a
          path alone (TanStack Router&apos;s), the adapter also takes the query and the fragment out
          of the address and passes them as <InlineCode>search</InlineCode> and{' '}
          <InlineCode>hash</InlineCode>.
        </p>
        <p className="text-body-large text-on-surface-variant">
          Keep React Aria&apos;s <InlineCode>RouterProvider</InlineCode> for what can&apos;t be a
          link element, such as the rows of a <InlineCode>List</InlineCode> with a selection: they
          open their <InlineCode>href</InlineCode> through <InlineCode>navigate</InlineCode>. Its{' '}
          <InlineCode>useHref</InlineCode> writes their address when the app has a base path, and
          should leave full URLs as they are, which a router&apos;s own may not. Without{' '}
          <InlineCode>LinkProvider</InlineCode>, every <InlineCode>href</InlineCode> goes through{' '}
          <InlineCode>RouterProvider</InlineCode>, and with neither, links are plain ones.
        </p>
        <CodeBlock code={ROUTER_SNIPPET} html={routerHtml} lang="tsx" title="providers.tsx" />
        <p className="text-body-large text-on-surface-variant">
          On Next.js, <InlineCode>NextRouterProvider</InlineCode> from{' '}
          <InlineCode>@windmorph/react/next</InlineCode> does both: links are Next.js&apos;s own{' '}
          <InlineCode>next/link</InlineCode>, so they prefetch. See the{' '}
          <IntentLink className="text-primary underline" href="/nextjs">
            Next.js guide
          </IntentLink>
          .
        </p>
        <CodeBlock code={NEXT_ROUTER_SNIPPET} html={nextRouterHtml} lang="tsx" title="layout.tsx" />
      </section>

      <section className="flex flex-col gap-4">
        <h2 id="vite-8-note" className="text-headline-small text-on-surface">
          Vite 8 note
        </h2>
        <p className="text-body-large text-on-surface-variant">
          Interactive modules ship with a <InlineCode>&quot;use client&quot;</InlineCode> directive.
          Vite 8 (rolldown) logs a harmless <InlineCode>MODULE_LEVEL_DIRECTIVE</InlineCode> warning
          for each one in client-only builds. Silence it in your Vite config.
        </p>
        <CodeBlock code={VITE_SNIPPET} html={viteHtml} lang="ts" title="vite.config.ts" />
      </section>

      <GuideApiReference path="/getting-started" />
    </article>
  );
}
