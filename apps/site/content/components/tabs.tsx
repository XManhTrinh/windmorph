import { tabsTokenSet } from '@windmorph/react';
import type { ComponentDoc } from './doc';
import { ExampleViewer } from '../../components/example-viewer';
import { readExampleSource } from '../../lib/example-source';
import { highlightSource } from '../../lib/highlight';
import { InlineCode } from '../../components/inline-code';
import { lazyExample } from '../../lib/lazy-example';

const TabsBadges = lazyExample('tabs/tabs-badges', 'TabsBadges');
const TabsPrimary = lazyExample('tabs/tabs-primary', 'TabsPrimary');
const TabsScrollable = lazyExample('tabs/tabs-scrollable', 'TabsScrollable');
const TabsSecondary = lazyExample('tabs/tabs-secondary', 'TabsSecondary');
const TabsDensityExample = lazyExample('tabs/tabs-density', 'TabsDensity');

/** Tabs page body: primary, secondary and scrollable rows, badges and alignment. */
export async function TabsBody(): Promise<ComponentDoc> {
  const [primary, secondary, scrollable, badges] = await Promise.all([
    readExampleSource('tabs/tabs-primary.tsx'),
    readExampleSource('tabs/tabs-secondary.tsx'),
    readExampleSource('tabs/tabs-scrollable.tsx'),
    readExampleSource('tabs/tabs-badges.tsx'),
  ]);
  const [primaryHtml, secondaryHtml, scrollableHtml, badgesHtml] = await Promise.all([
    highlightSource(primary),
    highlightSource(secondary),
    highlightSource(scrollable),
    highlightSource(badges),
  ]);

  const densitySource = await readExampleSource('tabs/tabs-density.tsx');
  const densityHtml = await highlightSource(densitySource);
  return {
    tokens: [tabsTokenSet],
    overview: (
      <>
        <section className="flex flex-col gap-6">
          <h2 id="examples" className="text-headline-small text-on-surface">
            Examples
          </h2>
          <ExampleViewer
            title="Primary tabs with panels"
            code={primary}
            html={primaryHtml}
            fileName="tabs-primary.tsx"
          >
            <TabsPrimary />
          </ExampleViewer>
          <ExampleViewer
            title="Secondary tabs"
            code={secondary}
            html={secondaryHtml}
            fileName="tabs-secondary.tsx"
          >
            <TabsSecondary />
          </ExampleViewer>
          <ExampleViewer
            title="Scrollable"
            code={scrollable}
            html={scrollableHtml}
            fileName="tabs-scrollable.tsx"
          >
            <TabsScrollable />
          </ExampleViewer>
          <ExampleViewer
            title="Badges, centred and swipeable"
            code={badges}
            html={badgesHtml}
            fileName="tabs-badges.tsx"
          >
            <TabsBadges />
          </ExampleViewer>
          <ExampleViewer
            title="Density"
            code={densitySource}
            html={densityHtml}
            fileName="tabs-density.tsx"
          >
            <TabsDensityExample />
          </ExampleViewer>
        </section>
      </>
    ),
    guidelines: (
      <>
        <section className="flex flex-col gap-3">
          <h2 id="purpose" className="text-headline-small text-on-surface">
            Purpose
          </h2>
          <p className="text-body-large text-on-surface-variant">
            Tabs organise content into peer sections on one screen and switch between them. Primary
            tabs sit at the top level with a content-width indicator; secondary tabs mark a nested
            level with a full-width indicator. Each <InlineCode>Tab</InlineCode> is a React Stately
            collection item identified by its <InlineCode>key</InlineCode>, with a{' '}
            <InlineCode>title</InlineCode>, an optional <InlineCode>icon</InlineCode> and its panel
            as <InlineCode>children</InlineCode>.
          </p>
          <p className="text-body-large text-on-surface-variant">
            Leave the panel out for tabs that only navigate. When there are more tabs than fit, use{' '}
            <InlineCode>scrollable</InlineCode> so they keep their width and the row scrolls instead
            of letting them shrink. On wide windows,{' '}
            <InlineCode>align=&quot;start&quot;</InlineCode> or{' '}
            <InlineCode>&quot;center&quot;</InlineCode> makes every fixed tab as wide as the widest
            and places the group at the leading edge or the centre. A <InlineCode>badge</InlineCode>{' '}
            marks news in a tab.
          </p>
          <p className="text-body-large text-on-surface-variant">
            <InlineCode>swipeable</InlineCode> lets a horizontal swipe on the panel change tab.
            Content that is swiped sideways itself keeps its swipes: a slider, a calendar, a
            carousel or another sideways scroller, a text field. Give a map, or other content that
            handles drags in script, <InlineCode>touch-action: pan-y</InlineCode> or{' '}
            <InlineCode>none</InlineCode>.
          </p>
        </section>
      </>
    ),
    api: (
      <>
        <section className="flex flex-col gap-3">
          <h2 id="differences-from-compose" className="text-headline-small text-on-surface">
            Differences from Compose
          </h2>
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              The <InlineCode>primary</InlineCode> indicator slides on the default spatial spring
              when the selection changes; on first paint and when the row or the selected tab&apos;s
              content resizes (a web font loading) it moves into place at once. Primary tabs draw it
              3px high with only its top corners rounded, as wide as the content (at least 24px);
              secondary tabs draw it 2px high across the whole tab (m3.material.io&apos;s
              measurements; Compose rounds every corner and uses 3px for both). The spec also says
              primary indicators are &quot;inset 2dp on each side&quot;; like Compose, the indicator
              is as wide as the tab&apos;s content (its label, or its icon when there is none),
              which already sits inside the tab&apos;s 16px padding, rather than 4px narrower.
            </li>
            <li>
              Where Compose defaults an unselected tab&apos;s colour to the selected one, the token
              colours are used (labels <InlineCode>on-surface-variant</InlineCode>, and{' '}
              <InlineCode>on-surface</InlineCode> on hover, focus or press).
            </li>
            <li>
              A scrollable row animates the selected tab to the centre on the default spatial
              spring.
            </li>
            <li>
              React Aria takes arrow-key direction from its locale, so Tabs reads its laid-out
              direction and supplies a matching <InlineCode>I18nProvider</InlineCode> locale for
              correct RTL behaviour.
            </li>
          </ul>
        </section>
      </>
    ),
  };
}
