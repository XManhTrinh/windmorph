import { listTokenSet } from '@windmorph/react';
import type { ComponentDoc } from './doc';
import { ExampleViewer } from '../../components/example-viewer';
import { readExampleSource } from '../../lib/example-source';
import { highlightSource } from '../../lib/highlight';
import { InlineCode } from '../../components/inline-code';
import { SavedDefault } from '../../components/saved-default';
import { lazyExample } from '../../lib/lazy-example';
import { IntentLink } from '../../components/intent-link';

const ListDividers = lazyExample('list/list-dividers', 'ListDividers');
const ListExpandable = lazyExample('list/list-expandable', 'ListExpandable');
const ListInteractive = lazyExample('list/list-interactive', 'ListInteractive');
const ListLinks = lazyExample('list/list-links', 'ListLinks');
const ListMedia = lazyExample('list/list-media', 'ListMedia');
const ListRadio = lazyExample('list/list-radio', 'ListRadio');
const ListStatic = lazyExample('list/list-static', 'ListStatic');
const ListToggles = lazyExample('list/list-toggles', 'ListToggles');
const ListSections = lazyExample('list/list-sections', 'ListSections');
const ListSelection = lazyExample('list/list-selection', 'ListSelection');
const ListDensityExample = lazyExample('list/list-density', 'ListDensity');
const ListReorder = lazyExample('list/list-reorder', 'ListReorder');

/**
 * List page body: static, media, dividers and line limits, link, interactive, switch and
 * checkbox, radio and expandable lists.
 */
export async function ListBody(): Promise<ComponentDoc> {
  const [staticSrc, media, dividers, links, interactive, toggles, radio, expandable] =
    await Promise.all([
      readExampleSource('list/list-static.tsx'),
      readExampleSource('list/list-media.tsx'),
      readExampleSource('list/list-dividers.tsx'),
      readExampleSource('list/list-links.tsx'),
      readExampleSource('list/list-interactive.tsx'),
      readExampleSource('list/list-toggles.tsx'),
      readExampleSource('list/list-radio.tsx'),
      readExampleSource('list/list-expandable.tsx'),
    ]);
  const [
    staticHtml,
    mediaHtml,
    dividersHtml,
    linksHtml,
    interactiveHtml,
    togglesHtml,
    radioHtml,
    expandableHtml,
  ] = await Promise.all([
    highlightSource(staticSrc),
    highlightSource(media),
    highlightSource(dividers),
    highlightSource(links),
    highlightSource(interactive),
    highlightSource(toggles),
    highlightSource(radio),
    highlightSource(expandable),
  ]);

  const selection = await readExampleSource('list/list-selection.tsx');
  const selectionHtml = await highlightSource(selection);
  const sections = await readExampleSource('list/list-sections.tsx');
  const sectionsHtml = await highlightSource(sections);

  const reorder = await readExampleSource('list/list-reorder.tsx');
  const reorderHtml = await highlightSource(reorder);
  const densitySource = await readExampleSource('list/list-density.tsx');
  const densityHtml = await highlightSource(densitySource);
  return {
    tokens: [listTokenSet],
    overview: (
      <>
        <section className="flex flex-col gap-6">
          <h2 id="examples" className="text-headline-small text-on-surface">
            Examples
          </h2>
          <ExampleViewer
            title="Static list"
            code={staticSrc}
            html={staticHtml}
            fileName="list-static.tsx"
          >
            <ListStatic />
          </ExampleViewer>
          <ExampleViewer
            title="Images and video"
            code={media}
            html={mediaHtml}
            fileName="list-media.tsx"
          >
            <ListMedia />
          </ExampleViewer>
          <ExampleViewer
            title="Dividers and line limits"
            code={dividers}
            html={dividersHtml}
            fileName="list-dividers.tsx"
          >
            <ListDividers />
          </ExampleViewer>
          <ExampleViewer title="Links" code={links} html={linksHtml} fileName="list-links.tsx">
            <ListLinks />
          </ExampleViewer>
          <ExampleViewer
            title="Interactive list"
            code={interactive}
            html={interactiveHtml}
            fileName="list-interactive.tsx"
          >
            <ListInteractive />
          </ExampleViewer>
          <ExampleViewer
            title="Single and multiple selection"
            code={selection}
            html={selectionHtml}
            fileName="list-selection.tsx"
          >
            <ListSelection />
          </ExampleViewer>
          <ExampleViewer
            title="Sections"
            code={sections}
            html={sectionsHtml}
            fileName="list-sections.tsx"
          >
            <ListSections />
          </ExampleViewer>
          <ExampleViewer
            title="Switch and checkbox items"
            code={toggles}
            html={togglesHtml}
            fileName="list-toggles.tsx"
          >
            <ListToggles />
          </ExampleViewer>
          <ExampleViewer title="Radio list" code={radio} html={radioHtml} fileName="list-radio.tsx">
            <ListRadio />
          </ExampleViewer>
          <ExampleViewer
            title="Expandable items"
            code={expandable}
            html={expandableHtml}
            fileName="list-expandable.tsx"
          >
            <ListExpandable />
          </ExampleViewer>
          <ExampleViewer
            title="Putting items in order"
            code={reorder}
            html={reorderHtml}
            fileName="list-reorder.tsx"
          >
            <ListReorder />
          </ExampleViewer>
          <ExampleViewer
            title="Density"
            code={densitySource}
            html={densityHtml}
            fileName="list-density.tsx"
          >
            <ListDensityExample />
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
            A list presents a vertical set of items, each with a headline and optional overline,
            supporting text and leading or trailing content. Use it for rows that stay visible; for
            a temporary set of choices anchored to a button use a <InlineCode>Menu</InlineCode>.
          </p>
          <p className="text-body-large text-on-surface-variant">
            <InlineCode>List</InlineCode> holds <InlineCode>ListItem</InlineCode> children
            identified by a React <InlineCode>key</InlineCode>. The <InlineCode>variant</InlineCode>{' '}
            is <InlineCode>standard</InlineCode> (flush) or <InlineCode>segmented</InlineCode>{' '}
            (rounded groups 2px apart). <InlineCode>ListSection</InlineCode> groups items, under a
            subheader when it has a <InlineCode>title</InlineCode>, in static, interactive and
            selection lists, but not in radio lists or lists with nested items.
          </p>
          <p className="text-body-large text-on-surface-variant">
            In a list with <InlineCode>selectionMode</InlineCode>, Escape unchecks every item, so a
            keyboard user can clear a selection. In a <InlineCode>Dialog</InlineCode> that takes the
            first Escape and leaves the dialog open;{' '}
            <InlineCode>escapeKeyBehavior=&quot;none&quot;</InlineCode> leaves Escape to the dialog.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 id="images-video-lines-and-dividers" className="text-headline-small text-on-surface">
            Images, video, lines and dividers
          </h2>
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              <InlineCode>ListItemImage</InlineCode> in <InlineCode>leading</InlineCode> is
              M3&apos;s 56dp image, cropped to fill. Pass <InlineCode>src</InlineCode>,{' '}
              <InlineCode>srcSet</InlineCode> and <InlineCode>sizes</InlineCode>, or your
              framework&apos;s image as its child. <InlineCode>fallback</InlineCode> (an icon) shows
              with no image or when it fails to load.
            </li>
            <li>
              <InlineCode>ListItemVideo</InlineCode> is a video&apos;s thumbnail, 100 × 56dp (
              <InlineCode>size=&quot;lg&quot;</InlineCode>: 114 × 64dp), with a play badge and its{' '}
              <InlineCode>duration</InlineCode>. Pressing it is pressing the item.
            </li>
            <li>
              Images and videos have 8dp corners (M3 Expressive). Change them with the list&apos;s{' '}
              <InlineCode>classNames.media</InlineCode> or their own{' '}
              <InlineCode>className</InlineCode>. <InlineCode>ListItemAvatar</InlineCode> is
              M3&apos;s 40dp avatar: a photo, or initials on{' '}
              <InlineCode>primary-container</InlineCode>. Icons in the leading and trailing content
              are 20dp.
            </li>
            <li>
              <InlineCode>headlineLines</InlineCode> and{' '}
              <InlineCode>supportingTextLines</InlineCode> (1 to 3), on the list or an item, end
              long text with &quot;…&quot;; the full text stays in the accessible name. M3&apos;s
              limits are one line of supporting text in a two-line item and two in a three-line
              item. There are no limits by default.
            </li>
            <li>
              <InlineCode>dividers=&quot;full&quot;</InlineCode> or{' '}
              <InlineCode>&quot;inset&quot;</InlineCode> (16dp from each side) draws M3&apos;s
              dividers between items of a standard list. Segmented items are already apart, so they
              don&apos;t take dividers.
            </li>
          </ul>
        </section>

        <section className="flex flex-col gap-3">
          <h2 id="putting-items-in-order" className="text-headline-small text-on-surface">
            Putting items in order
          </h2>
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              <InlineCode>onReorder</InlineCode> gives each item a handle. Dragged with a mouse, a
              finger or a pen, the item follows the pointer and the items it passes slide out of its
              way; it lands where it&apos;s dropped, and Escape puts it back. Pressed, the handle
              opens a menu: Move up, Move down, Move to top, Move to bottom, the way with the
              keyboard and without a drag.
            </li>
            <li>
              <InlineCode>onReorder(keys, move)</InlineCode> is called once a move lands, with every
              key in the new order. The order is yours: render the items in it, and save it.
            </li>
            <li>
              The handle sits at the end of each item (<InlineCode>reorderHandle</InlineCode>:{' '}
              <InlineCode>&quot;leading&quot;</InlineCode> puts it first);{' '}
              <InlineCode>dragHandleIcon</InlineCode> replaces its icon. A disabled item keeps its
              place and no item passes it, and a list of one item has no handle.
            </li>
            <li>
              For an item&apos;s own menu (Move up and Move down beside its other actions), call{' '}
              <InlineCode>useListItemReorder()</InlineCode> inside its content for{' '}
              <InlineCode>move</InlineCode> and <InlineCode>canMove</InlineCode>.
            </li>
            <li>
              A reorderable list is a grid list, selection included; it can&apos;t hold sections or
              nested items, or be a radio list. For rows of your own content rather than list items,
              Windmorph Pro has the{' '}
              <IntentLink href="/components/reorder-list" className="text-primary underline">
                Reorder list
              </IntentLink>
              , on the same engine.
            </li>
          </ul>
        </section>

        <section className="flex flex-col gap-3">
          <h2 id="which-list" className="text-headline-small text-on-surface">
            Which list
          </h2>
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              Items that go to other pages (a settings menu, legal pages): link items (
              <InlineCode>href</InlineCode>, with <InlineCode>current</InlineCode> on the page being
              shown), in a list without <InlineCode>onAction</InlineCode>. There an item also takes
              your router&apos;s own link in <InlineCode>render</InlineCode>; an item of an
              interactive list can&apos;t be a link element, so it takes{' '}
              <InlineCode>href</InlineCode> only.
            </li>
            <li>
              An on/off setting that applies at once: a switch item (
              <InlineCode>control=&quot;switch&quot;</InlineCode>), which stays plain when it&apos;s
              on. Choosing several items: checkbox items (
              <InlineCode>control=&quot;checkbox&quot;</InlineCode>), which take the selected
              colours when checked.
            </li>
            <li>
              One choice out of a few, applied at once: a radio list (<InlineCode>value</InlineCode>{' '}
              / <InlineCode>onChange</InlineCode>, each item with a <InlineCode>value</InlineCode>
              ).
            </li>
            <li>
              An item that opens something and also has its own switch: an interactive list with a{' '}
              <InlineCode>Switch</InlineCode> in the item&apos;s trailing content.
            </li>
            <li>
              Many options, or choices inside a form with a submit button:{' '}
              <InlineCode>RadioGroup</InlineCode>, <InlineCode>Checkbox</InlineCode> or{' '}
              <InlineCode>Switch</InlineCode> on their own.
            </li>
          </ul>
          <p className="text-body-large text-on-surface-variant">
            Switch, checkbox and radio items in a form are sent by their{' '}
            <InlineCode>name</InlineCode> (the list&apos;s, for a radio list).{' '}
            <SavedDefault name="item" value="state" prop="defaultChecked" /> For a radio list,
            that&apos;s the list&apos;s <InlineCode>defaultValue</InlineCode>.
          </p>
        </section>
      </>
    ),
    api: (
      <>
        <section className="flex flex-col gap-3">
          <h2 id="spec-values-and-differences" className="text-headline-small text-on-surface">
            Spec values and differences
          </h2>
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              Heights follow Compose: at least 56px (one line), 72px (overline or supporting text)
              and 88px (both); three-line items align to the top, others to the centre.
            </li>
            <li>
              16px padding at each side and 12px beside leading and trailing content, only when
              it&apos;s there: a text-only item&apos;s text spans 16px to 16px.
            </li>
            <li>
              Every <InlineCode>ListItem</InlineCode> and <InlineCode>SegmentedListItem</InlineCode>{' '}
              overload is covered: static items, clickable items (<InlineCode>onAction</InlineCode>,
              links), single selection (radio lists) and checkable items (switch and checkbox
              items). Selected items, chosen radio items and checked checkbox items take the
              selected colours and shape, as in Compose.
            </li>
            <li>
              Deviation: a switch item that&apos;s on stays plain, as a settings row, with only its
              switch showing the state; Compose fills it as it fills a checked item.{' '}
              <InlineCode>selectedWhenChecked</InlineCode> gives it Compose&apos;s look, and{' '}
              <InlineCode>selectedWhenChecked={'{false}'}</InlineCode> keeps a checkbox or radio
              item plain. The <InlineCode>selected-*</InlineCode> tokens set the colours.
            </li>
            <li>
              Deviation: switch items have the switch role, so screen readers say on and off;
              Compose gives every checkable item the checkbox role, because Android lists have no
              switch role.
            </li>
            <li>
              Not included: long press (<InlineCode>onLongClick</InlineCode>). On the web, an action
              needs a way in for every pointer and keyboard, so put it in a menu from a trailing
              icon button.
            </li>
            <li>
              Shape precedence (pressed, then selected or focused at 16px, then hovered at 12px,
              else 4px) is computed into one <InlineCode>data-shape</InlineCode> that morphs on the
              fast spatial spring; segmented groups round their outer corners.
            </li>
            <li>
              Deviation: standard items are transparent rather than Compose&apos;s{' '}
              <InlineCode>surface</InlineCode>, so a list takes the colour of its sheet, card or
              pane. A dragged item is opaque: level 4, large (16px) corners, the 16% dragged state
              layer, and <InlineCode>surface</InlineCode> behind a standard item (
              <InlineCode>ItemContainerColor</InlineCode>), as Compose&apos;s dragged list item. Not
              supported: swipe-to-reveal (Android only in M3).
            </li>
          </ul>
        </section>
      </>
    ),
  };
}
