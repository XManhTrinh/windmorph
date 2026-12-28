import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { CodeBlock } from '@windmorph/react-pro';
import { InlineCode } from '../../../components/inline-code';
import { highlightSource } from '../../../lib/highlight';
import { guideMetadata } from '../../../lib/site-metadata';
import { IntentLink } from '../../../components/intent-link';
import { GuideApiReference } from '../guide-api';

export const metadata: Metadata = guideMetadata('/api-conventions');

const SECTION = 'flex flex-col gap-4';
const HEADING = 'text-headline-small text-on-surface';
const TEXT = 'text-body-large text-on-surface-variant';
const LIST = 'flex list-disc flex-col gap-2 ps-6 text-body-large text-on-surface-variant';

const LABELS_SNIPPET = `// app/app-labels.tsx
'use client';

import type { ReactNode } from 'react';
import { LabelsProvider, type WindmorphLabels } from '@windmorph/react';

const words: WindmorphLabels = {
  TextField: {
    error: 'Fehler',
    characterCount: (count, max) => \`Zeichen: \${count} von \${max}\`,
  },
  DialogHeader: { close: 'Schließen' },
  Button: { pending: 'Wird geladen' },
};

export function AppLabels({ children }: { children: ReactNode }) {
  return <LabelsProvider labels={words}>{children}</LabelsProvider>;
}`;

const LOCALE_SNIPPET = `// app/layout.tsx
import { LocaleProvider, ThemeProvider } from '@windmorph/react';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <ThemeProvider>
          <LocaleProvider locale="en-US">{children}</LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}`;

/** One rule: what the props are called, and an example from the library. */
function Rule({ children }: { children: ReactNode }) {
  return <li>{children}</li>;
}

/**
 * The naming and API conventions every component of `@windmorph/react` and
 * `@windmorph/react-pro` follows, so a prop learnt on one component means the same on all.
 */
export default async function ApiConventionsPage() {
  const [labelsHtml, localeHtml] = await Promise.all([
    highlightSource(LABELS_SNIPPET, 'tsx'),
    highlightSource(LOCALE_SNIPPET, 'tsx'),
  ]);
  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-10">
      <header className="flex flex-col gap-3">
        <h1 className="text-headline-large text-on-surface">API conventions</h1>
        <p className={TEXT}>
          Every Windmorph component, in the core and in Pro, names its props the same way, so what
          you learn on one carries over to the next. The names follow HTML first, then M3 and the
          leading React libraries. A unit test reads every public prop, inherited ones included, and
          fails on a name these rules leave out.
        </p>
      </header>

      <section className={SECTION}>
        <h2 id="booleans" className={HEADING}>
          Booleans
        </h2>
        <ul className={LIST}>
          <Rule>
            A state is a plain adjective, as in HTML: <InlineCode>disabled</InlineCode>,{' '}
            <InlineCode>readOnly</InlineCode>, <InlineCode>required</InlineCode>,{' '}
            <InlineCode>invalid</InlineCode>, <InlineCode>open</InlineCode>. No{' '}
            <InlineCode>is</InlineCode>, <InlineCode>allows</InlineCode> or{' '}
            <InlineCode>should</InlineCode> prefix: <InlineCode>allowCustomValue</InlineCode>,{' '}
            <InlineCode>closeOnSelect</InlineCode>.
          </Rule>
          <Rule>
            Booleans are positive, with the common case as the default:{' '}
            <InlineCode>deselectable</InlineCode> (default <InlineCode>true</InlineCode>), not{' '}
            <InlineCode>disallowEmptySelection</InlineCode>.
          </Rule>
          <Rule>
            A prop that shows or hides an optional part is named after the part:{' '}
            <InlineCode>valueLabel</InlineCode>, <InlineCode>counter</InlineCode>,{' '}
            <InlineCode>ticks</InlineCode>, <InlineCode>closeButton</InlineCode>.
          </Rule>
          <Rule>
            A function that answers a question keeps its question form:{' '}
            <InlineCode>isDateUnavailable(date)</InlineCode>.
          </Rule>
        </ul>
      </section>

      <section className={SECTION}>
        <h2 id="state" className={HEADING}>
          Controlled and uncontrolled state
        </h2>
        <p className={TEXT}>
          Every piece of state comes as a triple: the value, its <InlineCode>default…</InlineCode>{' '}
          twin for uncontrolled use, and an <InlineCode>on…Change</InlineCode> callback that
          receives the new value first.
        </p>
        <ul className={LIST}>
          <Rule>
            One choice: <InlineCode>value</InlineCode> / <InlineCode>defaultValue</InlineCode> /{' '}
            <InlineCode>onChange</InlineCode> (<InlineCode>Select</InlineCode>,{' '}
            <InlineCode>Tabs</InlineCode>, <InlineCode>RadioGroup</InlineCode>, the sliders and
            pickers).
          </Rule>
          <Rule>
            Checkable inputs: <InlineCode>checked</InlineCode> /{' '}
            <InlineCode>defaultChecked</InlineCode> / <InlineCode>onCheckedChange</InlineCode> (
            <InlineCode>Checkbox</InlineCode>, <InlineCode>Switch</InlineCode>, list items). Toggle
            buttons and chips say <InlineCode>selected</InlineCode>, as M3 does; navigation items
            say <InlineCode>current</InlineCode>, since they mark the page the app is on (
            <InlineCode>aria-current</InlineCode>), not a selection.
          </Rule>
          <Rule>
            Overlays: <InlineCode>open</InlineCode> / <InlineCode>defaultOpen</InlineCode> /{' '}
            <InlineCode>onOpenChange</InlineCode>. Several choices in a group or collection (
            <InlineCode>ButtonGroup</InlineCode>, <InlineCode>ChipSet</InlineCode>,{' '}
            <InlineCode>List</InlineCode>, <InlineCode>Menu</InlineCode>):{' '}
            <InlineCode>selectedKeys</InlineCode> / <InlineCode>defaultSelectedKeys</InlineCode> /{' '}
            <InlineCode>onSelectionChange</InlineCode>. A field&apos;s choice is its{' '}
            <InlineCode>value</InlineCode> / <InlineCode>defaultValue</InlineCode> /{' '}
            <InlineCode>onChange</InlineCode>, several keys with{' '}
            <InlineCode>selectionMode=&quot;multiple&quot;</InlineCode> (
            <InlineCode>Select</InlineCode>, <InlineCode>Autocomplete</InlineCode>), as{' '}
            <InlineCode>Tabs</InlineCode> and a radio <InlineCode>List</InlineCode> report theirs.
          </Rule>
          <Rule>
            Ranges are <InlineCode>min</InlineCode> and <InlineCode>max</InlineCode>, as on an HTML
            input.
          </Rule>
          <Rule>
            When its form is reset, an uncontrolled field goes back to its default. A controlled one
            shows the value you pass, as React&apos;s own inputs do, so set your state in the
            form&apos;s <InlineCode>onReset</InlineCode>, which comes last. The field&apos;s own
            callback is no substitute: most fields call it with the value of their first render, a{' '}
            <InlineCode>Slider</InlineCode> or <InlineCode>RangeSlider</InlineCode> with the ends of
            its range, a <InlineCode>Select</InlineCode> for several choices with none, and{' '}
            <InlineCode>DateField</InlineCode> and <InlineCode>TimeField</InlineCode> don&apos;t
            call it.
          </Rule>
          <Rule>
            Hooks follow the same rule: <InlineCode>defaultExpanded</InlineCode>, not{' '}
            <InlineCode>initialExpanded</InlineCode>.
          </Rule>
        </ul>
      </section>

      <section className={SECTION}>
        <h2 id="events" className={HEADING}>
          Events
        </h2>
        <ul className={LIST}>
          <Rule>
            Buttons, cards, chips and links take <InlineCode>onPress</InlineCode>, which covers
            mouse, touch, pen and keyboard alike; <InlineCode>onClick</InlineCode> still works.
          </Rule>
          <Rule>
            An item of a collection is activated with <InlineCode>onAction(key)</InlineCode> (
            <InlineCode>List</InlineCode>, <InlineCode>Menu</InlineCode>); a{' '}
            <InlineCode>Carousel</InlineCode>&apos;s items have no keys, so its{' '}
            <InlineCode>onAction(index)</InlineCode> gets the item&apos;s index.
          </Rule>
          <Rule>
            The end of a motion is <InlineCode>onOpened</InlineCode> /{' '}
            <InlineCode>onClosed</InlineCode>; a drag or key that finishes changing a value is{' '}
            <InlineCode>onChangeEnd</InlineCode>.
          </Rule>
        </ul>
      </section>

      <section className={SECTION}>
        <h2 id="words" className={HEADING}>
          Words
        </h2>
        <p className={TEXT}>
          Every word a component shows or announces comes from its <InlineCode>labels</InlineCode>{' '}
          prop, with English defaults, so an app can translate all of them. Each key is documented
          with its default, and <InlineCode>labels</InlineCode> takes any of them (
          <InlineCode>{'labels={{ close: "Fermer" }}'}</InlineCode>). Names only your app knows,
          such as a list&apos;s <InlineCode>aria-label</InlineCode>, are required by the types.
        </p>
        <h3 id="translating-the-built-in-words" className="text-title-large text-on-surface">
          Translating the built-in words
        </h3>
        <p className={TEXT}>
          An app in another language gives its words once, to a{' '}
          <InlineCode>LabelsProvider</InlineCode> near its root. Its <InlineCode>labels</InlineCode>{' '}
          are keyed by component, and each key takes the words that component&apos;s own{' '}
          <InlineCode>labels</InlineCode> prop takes, so the editor completes them. The provider
          ships no translations: the words are your app&apos;s.
        </p>
        <CodeBlock code={LABELS_SNIPPET} html={labelsHtml} lang="tsx" title="app-labels.tsx" />
        <ul className={LIST}>
          <Rule>
            A component uses its English default, then the provider&apos;s word, then its own{' '}
            <InlineCode>labels</InlineCode>, which always wins. Providers nest and merge word by
            word, so a part of the app can change one word and keep the rest.
          </Rule>
          <Rule>
            A key is a labels type&apos;s name without <InlineCode>Labels</InlineCode>, so
            components that share a type share a key: <InlineCode>Button</InlineCode> covers{' '}
            <InlineCode>Button</InlineCode> and <InlineCode>IconButton</InlineCode>,{' '}
            <InlineCode>Chip</InlineCode> the chips, <InlineCode>DatePicker</InlineCode> both date
            pickers and <InlineCode>Snackbar</InlineCode> the snackbar and its host.
          </Rule>
          <Rule>
            A component built from another reads that one&apos;s words too, then its own:{' '}
            <InlineCode>DateField</InlineCode> reads <InlineCode>DatePicker</InlineCode>&apos;s, and{' '}
            <InlineCode>TimeField</InlineCode> reads <InlineCode>TimePicker</InlineCode>&apos;s and{' '}
            <InlineCode>PickerDialog</InlineCode>&apos;s, so the words they share are written once.
          </Rule>
          <Rule>
            Windmorph Pro&apos;s components read the same provider. Importing one adds its key (
            <InlineCode>Alert</InlineCode>, <InlineCode>DataTable</InlineCode>,{' '}
            <InlineCode>MessageField</InlineCode>…) to the provider&apos;s{' '}
            <InlineCode>labels</InlineCode>, so Pro&apos;s words sit beside the core&apos;s.
          </Rule>
          <Rule>
            Some words are functions (a character count), which a Server Component can&apos;t pass
            to a Client Component. Render the provider from a client file of your own, as above, and
            wrap the app in it.
          </Rule>
          <Rule>
            A component of your own reads the provider with <InlineCode>useLabels</InlineCode> from{' '}
            <InlineCode>@windmorph/react/primitives</InlineCode>, after adding its key to{' '}
            <InlineCode>WindmorphLabels</InlineCode> by declaration merging.
          </Rule>
        </ul>
        <p className={TEXT}>
          The provider&apos;s table below lists every key; each component&apos;s API tab lists its
          words under <InlineCode>labels</InlineCode>, with their defaults.
        </p>
        <h3 id="dates-times-and-numbers" className="text-title-large text-on-surface">
          Dates, times and numbers
        </h3>
        <p className={TEXT}>
          How a component writes a date, a time or a number (the order of a date, the 12- or 24-hour
          clock, digits, the first day of the week) comes from its locale, not from{' '}
          <InlineCode>labels</InlineCode>. Set it once with a{' '}
          <InlineCode>LocaleProvider</InlineCode>, passing the language your page is written in.
          Without one the components follow the browser&apos;s language (
          <InlineCode>en-US</InlineCode> on the server), which may not be the page&apos;s: an
          English page in a British browser gets 24-hour time fields beside 12-hour text.
        </p>
        <CodeBlock code={LOCALE_SNIPPET} html={localeHtml} lang="tsx" title="app/layout.tsx" />
        <ul className={LIST}>
          <Rule>
            Pass the same locale on the server and in the browser, so the first render matches. It
            is a string, so a Server Component can render the provider.
          </Rule>
          <Rule>
            A provider inside another sets the locale for its part of the page. It sets no{' '}
            <InlineCode>lang</InlineCode> or <InlineCode>dir</InlineCode>: set those on your own
            elements, <InlineCode>dir=&quot;rtl&quot;</InlineCode> included for a right-to-left
            language.
          </Rule>
          <Rule>
            A typed date can take an order of its own, apart from the language:{' '}
            <InlineCode>dateOrder=&quot;month-day-year&quot;</InlineCode> (or{' '}
            <InlineCode>&quot;day-month-year&quot;</InlineCode>,{' '}
            <InlineCode>&quot;year-month-day&quot;</InlineCode>) for someone who writes dates month
            first on a page in a day-first language. The hint, the placeholder, the typed text and
            what a form submits follow it, with the locale&apos;s separators; the calendar still
            names its months and weekdays in the page&apos;s language. A field&apos;s own{' '}
            <InlineCode>dateOrder</InlineCode> wins.
          </Rule>
          <Rule>
            Windmorph Pro&apos;s components follow the same provider: a calendar&apos;s month names,
            a data grid&apos;s decimal separator, a count written &quot;1.3K&quot;.
          </Rule>
          <Rule>
            <InlineCode>useLocale</InlineCode> returns the locale and its direction, for your own
            formatting, so your dates match the fields beside them, in a toolbar or list laid out
            the other way too: <InlineCode>new Intl.DateTimeFormat(useLocale().locale)</InlineCode>.
          </Rule>
        </ul>
      </section>

      <section className={SECTION}>
        <h2 id="placement-and-sizes" className={HEADING}>
          Placement, sizes and colours
        </h2>
        <ul className={LIST}>
          <Rule>
            Where a part goes is <InlineCode>…Placement</InlineCode>:{' '}
            <InlineCode>iconPlacement</InlineCode>, <InlineCode>fabPlacement</InlineCode>,{' '}
            <InlineCode>controlPlacement</InlineCode>. Sides are CSS&apos;s logical{' '}
            <InlineCode>start</InlineCode> and <InlineCode>end</InlineCode>, which follow the text
            direction.
          </Rule>
          <Rule>
            Multi-word values are hyphenated: <InlineCode>bottom-start</InlineCode>,{' '}
            <InlineCode>full-screen</InlineCode>, <InlineCode>space-between</InlineCode>.
          </Rule>
          <Rule>
            Icon slots are M3&apos;s <InlineCode>leadingIcon</InlineCode> and{' '}
            <InlineCode>trailingIcon</InlineCode>.
          </Rule>
          <Rule>
            Sizes share one scale, <InlineCode>xs</InlineCode> to <InlineCode>xl</InlineCode> (a FAB
            adds <InlineCode>default</InlineCode>). M3&apos;s named variants, such as a top app
            bar&apos;s <InlineCode>small</InlineCode> or <InlineCode>large</InlineCode>, are{' '}
            <InlineCode>variant</InlineCode>s, not sizes. The indicators M3 sizes freely,{' '}
            <InlineCode>LoadingIndicator</InlineCode> and a circular{' '}
            <InlineCode>ProgressIndicator</InlineCode>, take <InlineCode>size</InlineCode> as a
            number of px.
          </Rule>
          <Rule>
            A colour choice is <InlineCode>color</InlineCode>, named after an M3 colour role.
          </Rule>
        </ul>
      </section>

      <section className={SECTION}>
        <h2 id="elements-and-styling" className={HEADING}>
          Elements and styling
        </h2>
        <ul className={LIST}>
          <Rule>
            Every component with an element of its own takes <InlineCode>className</InlineCode>,{' '}
            <InlineCode>style</InlineCode>, <InlineCode>ref</InlineCode> and{' '}
            <InlineCode>id</InlineCode>. A field&apos;s <InlineCode>id</InlineCode> goes to its
            input or trigger, so a <InlineCode>{'<label for>'}</InlineCode> or an error summary
            reaches it.
          </Rule>
          <Rule>
            The root also takes its element&apos;s DOM attributes: <InlineCode>data-*</InlineCode>,{' '}
            <InlineCode>aria-*</InlineCode>, global attributes such as{' '}
            <InlineCode>title</InlineCode> and <InlineCode>lang</InlineCode>, and events. Where
            React Aria labels an inner element (a field&apos;s input, a tab list), the naming
            attributes (<InlineCode>aria-label</InlineCode>,{' '}
            <InlineCode>aria-labelledby</InlineCode>, <InlineCode>aria-describedby</InlineCode>),
            the attributes that describe that element (<InlineCode>aria-controls</InlineCode>,{' '}
            <InlineCode>aria-expanded</InlineCode>, <InlineCode>aria-haspopup</InlineCode>,{' '}
            <InlineCode>aria-autocomplete</InlineCode>,{' '}
            <InlineCode>aria-activedescendant</InlineCode>, <InlineCode>aria-required</InlineCode>,{' '}
            <InlineCode>aria-invalid</InlineCode>, <InlineCode>aria-readonly</InlineCode>) and the
            focus, key and input events go to that element instead, never to a wrapping{' '}
            <InlineCode>div</InlineCode> or <InlineCode>label</InlineCode>. Where the component sets
            those itself (a select&apos;s trigger, a combo box&apos;s input), it doesn&apos;t take
            them.
          </Rule>
          <Rule>
            <InlineCode>className</InlineCode> and <InlineCode>style</InlineCode> go on the
            outermost element; <InlineCode>classNames</InlineCode> reaches each part, with one slot
            name per part everywhere (<InlineCode>supportingText</InlineCode>,{' '}
            <InlineCode>close</InlineCode>, <InlineCode>back</InlineCode>).
          </Rule>
          <Rule>
            <InlineCode>as</InlineCode> picks the element where a component offers a choice (
            <InlineCode>{'as="div"'}</InlineCode>); <InlineCode>href</InlineCode> turns a button
            into a link.
          </Rule>
          <Rule>
            What takes <InlineCode>href</InlineCode> takes <InlineCode>render</InlineCode> instead:
            your router&apos;s own link as an element (
            <InlineCode>{'render={<Link href="/trips" />}'}</InlineCode>), with any of its options.
            A carousel has <InlineCode>itemRender</InlineCode> beside{' '}
            <InlineCode>itemHref</InlineCode>. Items of interactive lists take only{' '}
            <InlineCode>href</InlineCode>. See{' '}
            <IntentLink
              href="/getting-started#links-and-routing"
              className="text-primary underline"
            >
              Links and routing
            </IntentLink>
            .
          </Rule>
          <Rule>
            State shows on the root as <InlineCode>data-*</InlineCode> attributes, present or absent
            (<InlineCode>data-disabled</InlineCode>, <InlineCode>data-checked</InlineCode>,{' '}
            <InlineCode>data-open</InlineCode>), and choices as values (
            <InlineCode>data-variant</InlineCode>, <InlineCode>data-size</InlineCode>).
          </Rule>
          <Rule>
            How a dialog or sheet may be closed follows HTML&apos;s{' '}
            <InlineCode>{'<dialog closedby>'}</InlineCode>: <InlineCode>closedBy</InlineCode> is{' '}
            <InlineCode>any</InlineCode>, <InlineCode>closerequest</InlineCode> or{' '}
            <InlineCode>none</InlineCode>.
          </Rule>
        </ul>
      </section>

      <section className={SECTION}>
        <h2 id="pro" className={HEADING}>
          In Windmorph Pro
        </h2>
        <p className={TEXT}>
          Pro&apos;s components follow the same rules, and the same kind of test reads their props:
        </p>
        <ul className={LIST}>
          <Rule>
            A colour is <InlineCode>color</InlineCode> on <InlineCode>Avatar</InlineCode>,{' '}
            <InlineCode>Tag</InlineCode>, <InlineCode>Link</InlineCode>,{' '}
            <InlineCode>Skeleton</InlineCode>, <InlineCode>ShapedIcon</InlineCode> and{' '}
            <InlineCode>EmptyState</InlineCode>. An <InlineCode>Alert</InlineCode> names its kind
            with <InlineCode>severity</InlineCode> (<InlineCode>info</InlineCode> by default;{' '}
            <InlineCode>error</InlineCode> is read at once), since it decides the live region as
            well as the colours.
          </Rule>
          <Rule>
            Work in flight is <InlineCode>pending</InlineCode>, as on the core&apos;s{' '}
            <InlineCode>Button</InlineCode>: <InlineCode>MessageField</InlineCode> while sending,{' '}
            <InlineCode>ImageCropDialog</InlineCode> while saving.
          </Rule>
          <Rule>
            The end of a motion is <InlineCode>onClosed</InlineCode> (<InlineCode>Alert</InlineCode>
            , <InlineCode>Collapse</InlineCode>), focus on mount is{' '}
            <InlineCode>autoFocus</InlineCode>, and a tile of a grid is activated with{' '}
            <InlineCode>onAction</InlineCode> (<InlineCode>MediaGrid</InlineCode>).
          </Rule>
          <Rule>
            Sizes are on the same scale (<InlineCode>PinInput</InlineCode> and{' '}
            <InlineCode>Link</InlineCode> take <InlineCode>sm</InlineCode>,{' '}
            <InlineCode>md</InlineCode>, <InlineCode>lg</InlineCode>), and a shape is a value: a
            constant such as <InlineCode>cookie12SidedShape</InlineCode> from{' '}
            <InlineCode>@windmorph/react/primitives</InlineCode>, so an app bundles only the
            outlines it uses.
          </Rule>
          <Rule>
            Optional parts are named after the part (<InlineCode>counter</InlineCode>,{' '}
            <InlineCode>lineNumbers</InlineCode>, <InlineCode>idleIcon</InlineCode>), and root props
            reach the root on every component.
          </Rule>
        </ul>
      </section>

      <GuideApiReference path="/api-conventions" />
    </article>
  );
}
