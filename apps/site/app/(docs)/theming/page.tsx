import type { Metadata } from 'next';
import { CodeBlock } from '@windmorph/react-pro';
import { PalettesDemo } from '../../../examples/theming/palettes-demo';
import { ThemeSwitcherDemo } from '../../../examples/theming/theme-switcher-demo';
import { readExampleSource } from '../../../lib/example-source';
import { highlightSource } from '../../../lib/highlight';
import { guideMetadata } from '../../../lib/site-metadata';
import { InlineCode } from '../../../components/inline-code';
import { GuideApiReference } from '../guide-api';
import { IntentLink } from '../../../components/intent-link';

export const metadata: Metadata = guideMetadata('/theming');

const USE_THEME_SNIPPET = `import { useTheme } from '@windmorph/react';

function ThemeMenu() {
  const { theme, themes, setTheme, mode, setMode, resolvedMode } = useTheme();
  // theme / mode / contrast / motion plus resolvedMode (system -> light|dark)
  // and setters. Throws if used outside a ThemeProvider.
}`;

const PROVIDER_SNIPPET = `import { ThemeProvider } from '@windmorph/react';

<ThemeProvider
  defaultTheme="baseline"   // one of the six built-ins, or a createTheme() name
  defaultMode="system"      // light | dark | system
  defaultContrast="standard" // standard | medium | high
  defaultMotion="expressive" // expressive | standard
  storage="cookie"          // cookie (default) | local-storage | none
  storageKey="windmorph-theme"
>
  {children}
</ThemeProvider>;`;

const SCOPE_SNIPPET = `import { ThemeScope } from '@windmorph/react';

// Theme a subtree. Unset dimensions inherit from the nearest provider or scope; scopes nest.
<ThemeScope theme="forest" mode="dark">
  <PricingCard />
</ThemeScope>;`;

const DENSITY_SNIPPET = `import { ThemeProvider, ThemeScope, TextField, useTheme } from '@windmorph/react';

// App-wide: the reader's choice, remembered with the rest of the theme.
<ThemeProvider defaultDensity={0}>{children}</ThemeProvider>;

function DensitySetting() {
  const { density, setDensity } = useTheme(); // 0 | -1 | -2 | -3
  // Offer it as a setting, with controls of 48px or more (see below).
}

// A section, e.g. a data-heavy admin table's filters:
<ThemeScope density={-2}>
  <Filters />
</ThemeScope>;

// One component, overriding the theme:
<TextField label="Search" density={0} />;`;

const CREATE_THEME_SNIPPET = `import { createTheme, ThemeProvider } from '@windmorph/react';

const acme = createTheme({ name: 'acme', seed: '#0B57D0' });
// variant defaults to 'tonal-spot'; contrast defaults to all three levels.

<ThemeProvider themes={['baseline', acme]} defaultTheme="acme">
  {children}
</ThemeProvider>;`;

const CLI_SNIPPET = `# Generate a static CSS theme (light, dark and system for each contrast level).
npx @windmorph/react theme --seed "#0B57D0" --name acme --out acme-theme.css

# Options: --variant tonal-spot|neutral|vibrant|expressive (default tonal-spot),
#          --palette <name>=<source> (repeatable, see Mixing palettes),
#          --custom success|warning=<hex>, --no-harmonize (see Success and warning),
#          --spec 2025|2021 (default 2025, see Colour spec),
#          --contrast standard,medium,high (default all), --out <file> (else stdout).`;

const SPEC_SNIPPET = `import { createTheme } from '@windmorph/react';

// Surfaces and containers as in Google's published baseline tokens.
const classic = createTheme({ name: 'classic', seed: '#6750A4', spec: '2021' });

// The CLI takes the same option:
// npx @windmorph/react theme --name classic --seed "#6750A4" --spec 2021`;

const PALETTES_SNIPPET = `import { createTheme } from '@windmorph/react';

// Vivid accents on calm, nearly neutral surfaces.
const blue = createTheme({
  name: 'blue',
  seed: '#1877F2',
  variant: 'vibrant',
  palettes: { neutral: 'tonal-spot', neutralVariant: 'tonal-spot' },
});

// A brand's two colours: this site's theme takes the logo's blue as the seed and its
// teal as the tertiary palette, on the same calm surfaces.
const windmorph = createTheme({
  name: 'windmorph',
  seed: '#1F5AAB',
  variant: 'vibrant',
  palettes: { tertiary: '#2CDECE', neutral: 'tonal-spot', neutralVariant: 'tonal-spot' },
});

// The CLI takes the same option:
// npx @windmorph/react theme --name blue --seed "#1877F2" --variant vibrant \\
//   --palette neutral=tonal-spot --palette neutral-variant=tonal-spot`;

const CUSTOM_COLORS_SNIPPET = `import { createTheme } from '@windmorph/react';

// Every theme has success and warning roles: a green and an amber, harmonised to the seed.
<span className="bg-success-container text-on-success-container">Paid</span>;
<span className="bg-warning-container text-on-warning-container">Payment pending</span>;

// A brand's own status colours, at their exact hues.
const shop = createTheme({
  name: 'shop',
  seed: '#0B57D0',
  customColors: { success: '#0B8043', warning: '#E37400' },
  harmonize: false,
});

// The CLI takes the same options:
// npx @windmorph/react theme --name shop --seed "#0B57D0" \\
//   --custom success=#0B8043 --custom warning=#E37400 --no-harmonize`;

/** The four roles of each custom colour, as live swatches in the current theme. */
const CUSTOM_SWATCHES = [
  ['success', 'bg-success text-on-success', 'bg-success-container text-on-success-container'],
  ['warning', 'bg-warning text-on-warning', 'bg-warning-container text-on-warning-container'],
] as const;

const TOKENS_SNIPPET = `/* The page and its menus, dialogs and tooltips, after the library stylesheet. */
:root {
  --md-sys-shape-corner-full: 12px;
  --md-ref-typeface-brand: 'Inter';
}
/* Colours and elevation in every theme, ThemeScopes that re-theme a subtree too. */
:root,
[data-theme] {
  --md-sys-color-tertiary: #7d5260;
}
/* One theme, in every mode and contrast level. */
[data-theme='ocean'] {
  --md-sys-color-primary: #0050c8;
}
/* Motion in every scheme and scope, leaving reduced motion's 0ms in place. */
@media (prefers-reduced-motion: no-preference) {
  :root,
  [data-motion] {
    --md-sys-motion-spring-spatial-fast-duration: 300ms;
  }
}`;

const SCRIPT_SNIPPET = `// Static / exported sites: ThemeScript applies the stored theme before first paint.
import { DEFAULT_THEME_STATE, ThemeScript } from '@windmorph/react';

<html lang="en" suppressHydrationWarning>
  <head>
    <ThemeScript defaults={DEFAULT_THEME_STATE} />
  </head>
  {/* ThemeScript is exported from @windmorph/react, not @windmorph/react/next. */}
</html>;`;

export default async function ThemingPage() {
  const demoSource = await readExampleSource('theming/theme-switcher-demo.tsx');
  const palettesDemoSource = await readExampleSource('theming/palettes-demo.tsx');
  const [
    demoHtml,
    useThemeHtml,
    providerHtml,
    scopeHtml,
    densityHtml,
    createThemeHtml,
    cliHtml,
    palettesHtml,
    customColorsHtml,
    specHtml,
    palettesDemoHtml,
    tokensHtml,
    scriptHtml,
  ] = await Promise.all([
    highlightSource(demoSource, 'tsx'),
    highlightSource(USE_THEME_SNIPPET, 'tsx'),
    highlightSource(PROVIDER_SNIPPET, 'tsx'),
    highlightSource(SCOPE_SNIPPET, 'tsx'),
    highlightSource(DENSITY_SNIPPET, 'tsx'),
    highlightSource(CREATE_THEME_SNIPPET, 'tsx'),
    highlightSource(CLI_SNIPPET, 'bash'),
    highlightSource(PALETTES_SNIPPET, 'tsx'),
    highlightSource(CUSTOM_COLORS_SNIPPET, 'tsx'),
    highlightSource(SPEC_SNIPPET, 'tsx'),
    highlightSource(palettesDemoSource, 'tsx'),
    highlightSource(TOKENS_SNIPPET, 'css'),
    highlightSource(SCRIPT_SNIPPET, 'tsx'),
  ]);

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-10">
      <header className="flex flex-col gap-3">
        <h1 className="text-headline-large text-on-surface">Theming</h1>
        <p className="text-body-large text-on-surface-variant">
          Every colour, mode, contrast level, motion scheme and density is driven by tokens. Pick
          one of six built-in themes, generate your own from a seed colour, and switch any of the
          five dimensions at runtime or per subtree.
        </p>
      </header>

      <section className="flex flex-col gap-4">
        <h2 id="try-it" className="text-headline-small text-on-surface">
          Try it
        </h2>
        <p className="text-body-large text-on-surface-variant">
          This live demo drives a <InlineCode>ThemeScope</InlineCode> around the preview card, so
          the controls re-theme the card without touching the rest of the page.
        </p>
        {/* A live demo: the Markdown version of the page leaves it out. */}
        <div className="contents" data-markdown="skip">
          <ThemeSwitcherDemo />
        </div>
        <CodeBlock code={demoSource} html={demoHtml} lang="tsx" title="theme-switcher-demo.tsx" />
      </section>

      <section className="flex flex-col gap-4">
        <h2 id="the-five-dimensions" className="text-headline-small text-on-surface">
          The five dimensions
        </h2>
        <ul className="list-disc ps-6 text-body-large text-on-surface-variant">
          <li>
            <span className="text-on-surface">Theme</span> — six built-ins: baseline (the default,
            seed <InlineCode>#6750A4</InlineCode>), ocean (<InlineCode>#0061A4</InlineCode>), forest
            (<InlineCode>#386A20</InlineCode>), sunset (<InlineCode>#A04100</InlineCode>), rose (
            <InlineCode>#9C4146</InlineCode>) and slate (<InlineCode>#545F71</InlineCode>, the only{' '}
            <InlineCode>neutral</InlineCode> variant; the rest are{' '}
            <InlineCode>tonal-spot</InlineCode>). Scheme variants are{' '}
            <InlineCode>tonal-spot</InlineCode>, <InlineCode>neutral</InlineCode>,{' '}
            <InlineCode>vibrant</InlineCode> and <InlineCode>expressive</InlineCode>.
          </li>
          <li>
            <span className="text-on-surface">Mode</span> — <InlineCode>light</InlineCode>,{' '}
            <InlineCode>dark</InlineCode> or <InlineCode>system</InlineCode>.{' '}
            <InlineCode>system</InlineCode> follows <InlineCode>prefers-color-scheme</InlineCode>{' '}
            and resolves to <InlineCode>resolvedMode</InlineCode> on{' '}
            <InlineCode>useTheme()</InlineCode>.
          </li>
          <li>
            <span className="text-on-surface">Contrast</span> — <InlineCode>standard</InlineCode>,{' '}
            <InlineCode>medium</InlineCode> or <InlineCode>high</InlineCode>.
          </li>
          <li>
            <span className="text-on-surface">Motion</span> — <InlineCode>expressive</InlineCode>{' '}
            (the default) or <InlineCode>standard</InlineCode>. See the{' '}
            <IntentLink className="text-primary underline" href="/motion">
              Motion guide
            </IntentLink>
            .
          </li>
          <li>
            <span className="text-on-surface">Density</span> — <InlineCode>0</InlineCode> (the
            default) to <InlineCode>-3</InlineCode>, on the web only. See{' '}
            <a className="text-primary underline" href="#density">
              Density
            </a>
            .
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-4">
        <h2 id="themeprovider" className="text-headline-small text-on-surface">
          ThemeProvider
        </h2>
        <p className="text-body-large text-on-surface-variant">
          Each dimension is controlled (<InlineCode>theme</InlineCode>/<InlineCode>mode</InlineCode>
          /<InlineCode>contrast</InlineCode>/<InlineCode>motion</InlineCode> with the matching{' '}
          <InlineCode>onChange</InlineCode>) or uncontrolled (the <InlineCode>default*</InlineCode>{' '}
          props). The selection is remembered via <InlineCode>storage</InlineCode> (
          <InlineCode>cookie</InlineCode> by default, or <InlineCode>local-storage</InlineCode>/
          <InlineCode>none</InlineCode>) under <InlineCode>storageKey</InlineCode> (default{' '}
          <InlineCode>windmorph-theme</InlineCode>), read with{' '}
          <InlineCode>useSyncExternalStore</InlineCode> so there is no hydration mismatch, and
          written only once the selection changes, so a visitor who picks nothing gets no cookie.
          Only the person&apos;s own choices are stored: a dimension the app controls keeps the
          value stored for it, so an app can force a mode for a while and the visitor&apos;s own
          comes back when it stops. The browser&apos;s saved selection is applied right after
          hydration; with a streaming server, read the cookie there and pass every value as a{' '}
          <InlineCode>default*</InlineCode> prop (see No theme flash), since a theme change after
          hydration makes React render the Suspense boundaries still streaming on the client.{' '}
          <InlineCode>applyToDocument</InlineCode> (default true) writes the{' '}
          <InlineCode>data-*</InlineCode> attributes to <InlineCode>&lt;html&gt;</InlineCode>.
        </p>
        <CodeBlock code={PROVIDER_SNIPPET} html={providerHtml} lang="tsx" title="ThemeProvider" />
      </section>

      <section className="flex flex-col gap-4">
        <h2 id="reading-and-scoping-the-theme" className="text-headline-small text-on-surface">
          Reading &amp; scoping the theme
        </h2>
        <p className="text-body-large text-on-surface-variant">
          <InlineCode>useTheme()</InlineCode> returns the current <InlineCode>theme</InlineCode>,{' '}
          <InlineCode>mode</InlineCode>, <InlineCode>contrast</InlineCode>,{' '}
          <InlineCode>motion</InlineCode>, <InlineCode>resolvedMode</InlineCode> and{' '}
          <InlineCode>themes</InlineCode>, plus <InlineCode>setTheme</InlineCode>/
          <InlineCode>setMode</InlineCode>/<InlineCode>setContrast</InlineCode>/
          <InlineCode>setMotion</InlineCode>. It throws outside a provider.{' '}
          <InlineCode>useThemeScope()</InlineCode> returns the effective state at a point in the
          tree.
        </p>
        <CodeBlock code={USE_THEME_SNIPPET} html={useThemeHtml} lang="tsx" title="useTheme" />
        <p className="text-body-large text-on-surface-variant">
          <InlineCode>ThemeScope</InlineCode> re-themes a subtree. Any of its five props (theme,
          mode, contrast, motion and <InlineCode>density</InlineCode>) can be set; the rest inherit,
          and scopes nest. It renders a <InlineCode>div</InlineCode>; inside content that takes only
          phrasing content, such as a <InlineCode>button</InlineCode>, a <InlineCode>p</InlineCode>{' '}
          or a <InlineCode>label</InlineCode>, <InlineCode>as=&quot;span&quot;</InlineCode> renders
          a <InlineCode>span</InlineCode> that does everything the same.
        </p>
        <p className="text-body-large text-on-surface-variant">
          The <InlineCode>dark:</InlineCode> variant follows the nearest scope with a mode, its{' '}
          <InlineCode>system</InlineCode> read from the device: inside a light scope on a dark page
          it doesn&apos;t apply, and inside a dark scope within that light one it does again. That
          holds for scopes nested up to three deep, which covers a page, a scope and an overlay or
          card inside it.
        </p>
        <CodeBlock code={SCOPE_SNIPPET} html={scopeHtml} lang="tsx" title="ThemeScope" />
      </section>

      <section className="flex flex-col gap-4">
        <h2 id="density" className="text-headline-small text-on-surface">
          Density
        </h2>
        <p className="text-body-large text-on-surface-variant">
          On the web, M3 lets components be denser: <InlineCode>density</InlineCode> goes from{' '}
          <InlineCode>0</InlineCode> (the default) to <InlineCode>-3</InlineCode>, and each step
          takes 4px off a component&apos;s height by trimming the padding above and below its
          content. Text fields, selects, autocompletes, search fields and search bars go from 56px
          to 44px (a search bar in a search app bar stays 56px), menus and their options from 44px
          to 32px items, and the typed fields of the date and time pickers follow. The date
          picker&apos;s calendar and the time picker&apos;s dial keep their size, since their 48px
          targets are part of their accessibility.
        </p>
        <p className="text-body-large text-on-surface-variant">
          The controls follow too, after Material Components Web&apos;s density: checkboxes and
          radio buttons shrink their state layer from 40px to 28px (a radio group keeps its rows
          48px apart), a switch its state layer from 40px to 32px, chips go from 32px to 24px (a
          chip set keeps its rows 48px apart), icon buttons lose 4px of height and width at every
          size (a small one 40px to 28px), so button groups of them follow, tabs go from 48px to
          36px (64px to 52px with icons above), and list items lose 4px a step (one line 56px to
          44px), section subheaders too.
        </p>
        <p className="text-body-large text-on-surface-variant">
          Icon buttons keep their size where the part around them keeps its own: in a text
          field&apos;s icon slots, on the pickers, in top app bars and search app bars, in docked
          and floating toolbars (their button groups too), in search bars, search fields and search
          views, in a navigation rail&apos;s header, and in full-screen dialog and side sheet
          headers, beside a bottom sheet&apos;s drag handle too. An icon button&apos;s own{' '}
          <InlineCode>density</InlineCode> still wins. Buttons have no density: for a denser layout,
          use a smaller <InlineCode>size</InlineCode>.
        </p>
        <p className="text-body-large text-on-surface-variant">
          Set it app-wide with <InlineCode>ThemeProvider</InlineCode> (
          <InlineCode>density</InlineCode> / <InlineCode>defaultDensity</InlineCode> /{' '}
          <InlineCode>onDensityChange</InlineCode>, and <InlineCode>setDensity</InlineCode> on{' '}
          <InlineCode>useTheme()</InlineCode>; it&apos;s stored with the theme), for a section with{' '}
          <InlineCode>ThemeScope density</InlineCode>, or on one component with its{' '}
          <InlineCode>density</InlineCode> prop, which wins. Each writes a{' '}
          <InlineCode>data-density</InlineCode> attribute that sets{' '}
          <InlineCode>--md-sys-density</InlineCode> for everything inside, so density is plain CSS:
          it works in server-rendered and static pages, and menus and other overlays take the
          density of where they open.
        </p>
        <CodeBlock code={DENSITY_SNIPPET} html={densityHtml} lang="tsx" title="Density" />
        <ul className="list-disc ps-6 text-body-large text-on-surface-variant">
          <li>
            <span className="text-on-surface">Make it a choice, not a default.</span> M3:
            &quot;Don&apos;t apply density to text fields by default. This lowers their targets
            below the recommended 48x48 CSS pixels. Instead, give people a way to choose a higher
            density, like selecting a denser layout or changing the theme.&quot; This site&apos;s
            display settings have one.
          </li>
          <li>
            <span className="text-on-surface">Keep the way back easy.</span> The control that
            changes density keeps 48px targets at every level (M3: &quot;keep all the targets to
            change it at a minimum of 48x48 CSS pixels&quot;); a button group of small buttons, as
            in the display settings, does.
          </li>
          <li>
            <span className="text-on-surface">Targets.</span> A dense field still answers a press
            within 48px of its centre, and its icon buttons keep 48px targets. Dense checkboxes,
            radio buttons, switches, chips and icon buttons keep 48 × 48px targets that reach past
            their containers (M3: chips &quot;must also have a minimum 48dp target size, regardless
            of placement or density&quot;), and the chip sets, radio groups and autocomplete fields
            that stack them keep their rows 48px apart, so two targets never overlap. The one
            narrower target is the remove button beside a chip&apos;s toggle or action: 41px wide,
            so it never covers the chip&apos;s label. Dense menu items (40, 36 and 32px), tabs and
            list items are adjacent rows, so their targets can&apos;t reach 48px without overlapping
            the next one; they stay above WCAG 2.5.8&apos;s 24px minimum, and density is the
            reader&apos;s own choice.
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-4">
        <h2 id="custom-themes" className="text-headline-small text-on-surface">
          Custom themes
        </h2>
        <p className="text-body-large text-on-surface-variant">
          <InlineCode>createTheme()</InlineCode> generates a theme from a seed colour with the M3
          2025 colour spec (or the earlier 2021 one, see Colour spec). Pass the result in{' '}
          <InlineCode>ThemeProvider</InlineCode>’s <InlineCode>themes</InlineCode> prop.
        </p>
        <CodeBlock
          code={CREATE_THEME_SNIPPET}
          html={createThemeHtml}
          lang="tsx"
          title="createTheme"
        />
        <p className="text-body-large text-on-surface-variant">
          For static sites, the CLI writes the same CSS to a file. The only subcommand is{' '}
          <InlineCode>theme</InlineCode>.
        </p>
        <CodeBlock code={CLI_SNIPPET} html={cliHtml} lang="bash" title="Terminal" />
      </section>

      <section className="flex flex-col gap-4">
        <h2 id="mixing-palettes" className="text-headline-small text-on-surface">
          Mixing palettes
        </h2>
        <p className="text-body-large text-on-surface-variant">
          An M3 scheme is built from six tonal palettes, the core colours of Material Theme Builder:{' '}
          <InlineCode>primary</InlineCode>, <InlineCode>secondary</InlineCode>,{' '}
          <InlineCode>tertiary</InlineCode>, <InlineCode>error</InlineCode>,{' '}
          <InlineCode>neutral</InlineCode> and <InlineCode>neutralVariant</InlineCode>. The{' '}
          <InlineCode>palettes</InlineCode> option takes any of them from another variant of the
          same seed, or from a hex colour. Every role still takes its tone from the M3 spec for the
          theme&apos;s own variant, so text keeps its contrast.
        </p>
        <p className="text-body-large text-on-surface-variant">
          A common use is vivid accents on calm surfaces: <InlineCode>vibrant</InlineCode> tints the
          surfaces too, which can be strong in dark mode, so take the neutral palettes from{' '}
          <InlineCode>tonal-spot</InlineCode>. A hex neutral keeps its own chroma, so pick a greyish
          one; a variant source is the easy way to calm surfaces.
        </p>
        <p className="text-body-large text-on-surface-variant">
          A brand&apos;s second colour goes in a palette too. This site&apos;s own theme is built
          that way: the Windmorph logo&apos;s blue is the seed, its teal is the{' '}
          <InlineCode>tertiary</InlineCode> palette, and the neutrals come from{' '}
          <InlineCode>tonal-spot</InlineCode>.
        </p>
        {/* A live demo: the Markdown version of the page leaves it out. */}
        <div className="contents" data-markdown="skip">
          <PalettesDemo />
        </div>
        <CodeBlock code={PALETTES_SNIPPET} html={palettesHtml} lang="tsx" title="palettes" />
        <CodeBlock
          code={palettesDemoSource}
          html={palettesDemoHtml}
          lang="tsx"
          title="palettes-demo.tsx"
        />
      </section>

      <section className="flex flex-col gap-4">
        <h2 id="success-and-warning" className="text-headline-small text-on-surface">
          Success and warning
        </h2>
        <p className="text-body-large text-on-surface-variant">
          M3 has no key colour for success or warning, so every theme adds them the way Material
          Theme Builder makes custom colours: a green and an amber, turned slightly toward the seed
          so they belong to the theme, each with <InlineCode>success</InlineCode>,{' '}
          <InlineCode>on-success</InlineCode>, <InlineCode>success-container</InlineCode> and{' '}
          <InlineCode>on-success-container</InlineCode> roles (and the same for warning). Their
          tones follow M3&apos;s error roles, so they have the same contrast in every mode and at
          every contrast level.
        </p>
        <p className="text-body-large text-on-surface-variant">
          <InlineCode>customColors</InlineCode> sets your own, and{' '}
          <InlineCode>harmonize: false</InlineCode> keeps their exact hues.
        </p>
        <div className="grid gap-3 medium:grid-cols-2">
          {CUSTOM_SWATCHES.map(([name, strong, container]) => (
            <div key={name} className="flex overflow-hidden rounded-corner-medium text-label-large">
              <span className={`flex-1 px-4 py-3 ${strong}`}>{name}</span>
              <span className={`flex-1 px-4 py-3 ${container}`}>{name}-container</span>
            </div>
          ))}
        </div>
        <CodeBlock
          code={CUSTOM_COLORS_SNIPPET}
          html={customColorsHtml}
          lang="tsx"
          title="success and warning"
        />
      </section>

      <section className="flex flex-col gap-4">
        <h2 id="colour-spec" className="text-headline-small text-on-surface">
          Colour spec
        </h2>
        <p className="text-body-large text-on-surface-variant">
          Themes are built with M3&apos;s 2025 colour spec. Google&apos;s published baseline tokens
          (Material Web, Android&apos;s <InlineCode>tokens.xml</InlineCode>) use the earlier
          mapping. <InlineCode>spec: &apos;2021&apos;</InlineCode> builds a theme with that one: the
          dark surfaces sit at tones 6, 10, 12, 17 and 22 instead of 4, 6, 9, 12 and 15, so a menu
          stands further off a card, and the containers are paler, with darker text on them.
        </p>
        <p className="text-body-large text-on-surface-variant">
          Only the tone mapping changes, not the palettes: the seed&apos;s own palettes still decide
          the hues, so the result is close to Google&apos;s surfaces and containers, not identical
          to its hand-tuned primary. The built-in themes stay on 2025, and each theme carries its
          own CSS, so themes of both specs can share an app.
        </p>
        <CodeBlock code={SPEC_SNIPPET} html={specHtml} lang="tsx" title="spec" />
      </section>

      <section className="flex flex-col gap-4">
        <h2 id="overriding-tokens" className="text-headline-small text-on-surface">
          Overriding tokens
        </h2>
        <p className="text-body-large text-on-surface-variant">
          The five attributes are <InlineCode>data-theme</InlineCode>,{' '}
          <InlineCode>data-mode</InlineCode>, <InlineCode>data-contrast</InlineCode>,{' '}
          <InlineCode>data-motion</InlineCode> and <InlineCode>data-density</InlineCode>. Override
          any token with a plain rule after the library stylesheet: <InlineCode>:root</InlineCode>{' '}
          for the page and the menus, dialogs and tooltips opened from it, or{' '}
          <InlineCode>[data-theme=&quot;ocean&quot;]</InlineCode> for one theme. The themes set{' '}
          <InlineCode>--md-sys-color-*</InlineCode> on zero-specificity{' '}
          <InlineCode>:where()</InlineCode> selectors, so your rule always wins, in every mode and
          contrast level. A literal colour is the same in light and dark mode, so check its contrast
          in both, or generate a theme instead.
        </p>
        <p className="text-body-large text-on-surface-variant">
          A <InlineCode>ThemeScope</InlineCode>, and an overlay opened inside one, carries only the
          attributes that differ from the page, so a <InlineCode>:root</InlineCode> value reaches
          everything it doesn&apos;t change. One that changes the theme, mode or contrast, or has a{' '}
          <InlineCode>className</InlineCode> or <InlineCode>style</InlineCode> variables of its own
          (which may set a colour role, so the shadows follow it), sets that theme&apos;s colours
          and elevation again on its own element, and one that changes the motion scheme its
          springs: for a value that holds there too, write{' '}
          <InlineCode>:root, [data-theme]</InlineCode> (colours and elevation) or{' '}
          <InlineCode>:root, [data-motion]</InlineCode> (motion). Put motion values inside{' '}
          <InlineCode>@media (prefers-reduced-motion: no-preference)</InlineCode>, or they replace
          the 0ms spatial springs reduced motion sets.
        </p>
        <CodeBlock code={TOKENS_SNIPPET} html={tokensHtml} lang="css" title="globals.css" />
      </section>

      <section className="flex flex-col gap-4">
        <h2 id="no-theme-flash" className="text-headline-small text-on-surface">
          No theme flash
        </h2>
        <p className="text-body-large text-on-surface-variant">
          With a server, read the cookie: <InlineCode>getThemeFromCookies()</InlineCode> from{' '}
          <InlineCode>@windmorph/react/next</InlineCode> and render{' '}
          <InlineCode>
            &lt;html {'{'}...themeAttributes(theme){'}'}&gt;
          </InlineCode>{' '}
          and pass every value to <InlineCode>ThemeProvider</InlineCode> as its{' '}
          <InlineCode>default*</InlineCode> prop — see the{' '}
          <IntentLink className="text-primary underline" href="/nextjs">
            Next.js guide
          </IntentLink>
          . For a static or exported site, render <InlineCode>ThemeScript</InlineCode> in{' '}
          <InlineCode>&lt;head&gt;</InlineCode> with{' '}
          <InlineCode>suppressHydrationWarning</InlineCode> on <InlineCode>&lt;html&gt;</InlineCode>
          . <InlineCode>ThemeScript</InlineCode> and <InlineCode>DEFAULT_THEME_STATE</InlineCode> (
          <InlineCode>
            {
              '{ theme: "baseline", mode: "system", contrast: "standard", motion: "expressive", density: 0 }'
            }
          </InlineCode>
          ) come from <InlineCode>@windmorph/react</InlineCode>, not <InlineCode>/next</InlineCode>.
        </p>
        <CodeBlock code={SCRIPT_SNIPPET} html={scriptHtml} lang="tsx" title="layout.tsx" />
      </section>

      <GuideApiReference path="/theming" />
    </article>
  );
}
