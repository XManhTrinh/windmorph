import type { ComponentDoc } from './doc';
import { listDetailLayoutTokenSet } from '@windmorph/react-pro';
import { ExampleViewer } from '../../components/example-viewer';
import { TokenTable } from '../../components/token-table';
import { readExampleSource } from '../../lib/example-source';
import { highlightSource } from '../../lib/highlight';
import { InlineCode } from '../../components/inline-code';
import { lazyExample } from '../../lib/lazy-example';

const ListDetailInbox = lazyExample('list-detail-layout/list-detail-inbox', 'ListDetailInbox');
const ListDetailSettings = lazyExample(
  'list-detail-layout/list-detail-settings',
  'ListDetailSettings',
);

/** List-detail layout page body: when to use it, examples and theming. */
export async function ListDetailLayoutBody(): Promise<ComponentDoc> {
  const [settings, inbox] = await Promise.all([
    readExampleSource('list-detail-layout/list-detail-settings.tsx'),
    readExampleSource('list-detail-layout/list-detail-inbox.tsx'),
  ]);
  const [settingsHtml, inboxHtml] = await Promise.all([
    highlightSource(settings),
    highlightSource(inbox),
  ]);

  return {
    overview: (
      <>
        <section className="flex flex-col gap-6">
          <h2 id="examples" className="text-headline-small text-on-surface">
            Examples
          </h2>
          <ExampleViewer
            title="Settings"
            code={settings}
            html={settingsHtml}
            fileName="list-detail-settings.tsx"
          >
            <ListDetailSettings />
          </ExampleViewer>
          <ExampleViewer
            title="An inbox, with filled panes"
            code={inbox}
            html={inboxHtml}
            fileName="list-detail-inbox.tsx"
          >
            <ListDetailInbox />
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
            The list-detail layout shows a list of items and the one that&apos;s open. When the
            layout is narrower than 840px, one pane shows at a time: the list, or the open item with
            a way back. From 840px wide the list sits beside the open item, so people can move
            between items without losing their place. It is{' '}
            <strong className="text-on-surface">not an M3 component</strong>: M3 defines list-detail
            as a canonical layout, and this one comes from{' '}
            <InlineCode>@windmorph/react-pro</InlineCode>, built from M3&apos;s window size class
            thresholds, pane widths and spacer, colour roles, shapes and the shared axis transition.
          </p>
          <p className="text-body-large text-on-surface-variant">
            Use Tabs for a few peer views of the same thing, and a Dialog for a short task that
            doesn&apos;t need its own URL.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 id="panes-and-widths" className="text-headline-small text-on-surface">
            Panes and widths
          </h2>
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              <strong className="text-on-surface">Its own width decides:</strong> the thresholds are
              M3&apos;s window size classes, measured on the width the layout&apos;s wrapper gives
              it (a CSS container query), not the window&apos;s. In a side panel, a dialog or a page
              column narrower than 840px it shows one pane on any screen, and the server still
              renders the right layout. In a parent that sizes to its content (an inline block, a
              dialog&apos;s panel) it takes the list&apos;s width rather than collapsing.
            </li>
            <li>
              <strong className="text-on-surface">Compact and medium</strong> (below 840px): one
              pane, chosen by <InlineCode>active</InlineCode>. The <InlineCode>back</InlineCode>{' '}
              slot shows at the top of the open item.
            </li>
            <li>
              <strong className="text-on-surface">Expanded and wider</strong> (840px and up): both
              panes, a fixed list (360px, 412px from 1200px, or <InlineCode>listWidth</InlineCode>)
              beside a flexible detail, with M3&apos;s 24px spacer. The list is sticky; set{' '}
              <InlineCode>stickyTop</InlineCode> to stop it below a sticky top app bar. Inside a
              container that scrolls by itself and is shorter than the window (an app frame&apos;s
              pane, a dialog), set <InlineCode>--wm-list-detail-layout-available-height</InlineCode>{' '}
              to the container&apos;s height, so the list ends at its edge.
            </li>
            <li>
              <strong className="text-on-surface">URL-driven:</strong> in an app, make the list
              items links (<InlineCode>href</InlineCode> or <InlineCode>render</InlineCode>) and
              pass <InlineCode>active</InlineCode> from the route:{' '}
              <InlineCode>&quot;list&quot;</InlineCode> on the list&apos;s route,{' '}
              <InlineCode>&quot;detail&quot;</InlineCode> on an item&apos;s. The panes switch with
              CSS, so a server-rendered page never jumps. Render it in a shared route layout so it
              stays mounted between items.
            </li>
            <li>
              With one pane, they switch with M3&apos;s shared axis transition both ways: the
              outgoing pane fades and slides out before it hides, and the incoming one fades and
              slides in. Focus moves to the new pane without scrolling the page. When the layout
              widens to both panes, focus stays on the pane that has it. Going back, the item that
              was open stays in the fading pane; where <InlineCode>detail</InlineCode> is a
              framework&apos;s route outlet (a Next.js layout&apos;s{' '}
              <InlineCode>children</InlineCode>), which can only draw the new route, the pane goes
              at once and the list still slides in.
            </li>
            <li>
              <strong className="text-on-surface">The page keeps its heading:</strong> with one
              pane, the list and its heading are gone while an item is open.{' '}
              <InlineCode>pageHeading</InlineCode> says the page&apos;s heading again, first in the
              detail pane, for assistive technology only (visually hidden), so the page always has
              its heading. It is usually the list&apos;s own heading&apos;s words, at{' '}
              <InlineCode>pageHeadingLevel</InlineCode> (1 by default). From 840px, with the list
              beside it, it isn&apos;t there for anyone. It switches in CSS, so the server&apos;s
              HTML is right.
            </li>
            <li>
              <InlineCode>variant</InlineCode>: <InlineCode>plain</InlineCode> (the default) puts
              the panes on the page&apos;s surface; <InlineCode>filled</InlineCode> makes each a{' '}
              <InlineCode>surface-container-low</InlineCode> container with large corners.
            </li>
          </ul>
        </section>
      </>
    ),
    api: (
      <>
        <section className="flex flex-col gap-3">
          <h2 id="theming-and-tokens" className="text-headline-small text-on-surface">
            Theming &amp; tokens
          </h2>
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              Only colour roles: filled panes use <InlineCode>surface-container-low</InlineCode>{' '}
              with large corners, and keep a border in forced-colours mode, so it follows every
              theme, mode and contrast level.
            </li>
            <li>
              Set the tokens below on the layout or any ancestor (its root carries{' '}
              <InlineCode>data-tokens=&quot;wm-list-detail-layout&quot;</InlineCode>);{' '}
              <InlineCode>listWidth</InlineCode> and <InlineCode>stickyTop</InlineCode> set{' '}
              <InlineCode>list-width</InlineCode> and <InlineCode>sticky-top</InlineCode> for one
              layout. The old <InlineCode>--wm-list-detail-list-width</InlineCode> and{' '}
              <InlineCode>--wm-list-detail-sticky-top</InlineCode> are now{' '}
              <InlineCode>--wm-list-detail-layout-list-width</InlineCode> and{' '}
              <InlineCode>--wm-list-detail-layout-sticky-top</InlineCode>.
            </li>
            <li>
              Override any part with <InlineCode>className</InlineCode> and{' '}
              <InlineCode>classNames</InlineCode> (root, the size container; panes, the grid or row
              holding them; list, detail, back, pageHeading).
            </li>
          </ul>
          <TokenTable set={listDetailLayoutTokenSet} caption="List-detail layout tokens" />
        </section>
      </>
    ),
  };
}
