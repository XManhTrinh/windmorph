import { buttonTokenSet } from '@windmorph/react';
import type { ComponentDoc } from './doc';
import { ExampleViewer } from '../../components/example-viewer';
import { readExampleSource } from '../../lib/example-source';
import { highlightSource } from '../../lib/highlight';
import { InlineCode } from '../../components/inline-code';
import { lazyExample } from '../../lib/lazy-example';

const ButtonLink = lazyExample('button/button-link', 'ButtonLink');
const ButtonSizes = lazyExample('button/button-sizes', 'ButtonSizes');
const ButtonToggle = lazyExample('button/button-toggle', 'ButtonToggle');
const ButtonVariants = lazyExample('button/button-variants', 'ButtonVariants');
const ButtonShapes = lazyExample('button/button-shapes', 'ButtonShapes');
const ButtonToggleVariants = lazyExample('button/button-toggle-variants', 'ButtonToggleVariants');
const ButtonPending = lazyExample('button/button-pending', 'ButtonPending');
const ButtonSoftDisabled = lazyExample('button/button-soft-disabled', 'ButtonSoftDisabled');
const ButtonPendingIndicator = lazyExample(
  'button/button-pending-indicator',
  'ButtonPendingIndicator',
);

/** Button page body: purpose, live examples and Compose differences. */
export async function ButtonBody(): Promise<ComponentDoc> {
  const [variants, sizes, toggle, link] = await Promise.all([
    readExampleSource('button/button-variants.tsx'),
    readExampleSource('button/button-sizes.tsx'),
    readExampleSource('button/button-toggle.tsx'),
    readExampleSource('button/button-link.tsx'),
  ]);
  const [variantsHtml, sizesHtml, toggleHtml, linkHtml] = await Promise.all([
    highlightSource(variants),
    highlightSource(sizes),
    highlightSource(toggle),
    highlightSource(link),
  ]);

  const [shapesSrc, toggleVariantsSrc] = await Promise.all([
    readExampleSource('button/button-shapes.tsx'),
    readExampleSource('button/button-toggle-variants.tsx'),
  ]);
  const [shapesSrcHtml, toggleVariantsSrcHtml] = await Promise.all([
    highlightSource(shapesSrc),
    highlightSource(toggleVariantsSrc),
  ]);

  const softDisabledSrc = await readExampleSource('button/button-soft-disabled.tsx');
  const softDisabledHtml = await highlightSource(softDisabledSrc);
  const [pendingSrc, pendingIndicatorSrc] = await Promise.all([
    readExampleSource('button/button-pending.tsx'),
    readExampleSource('button/button-pending-indicator.tsx'),
  ]);
  const [pendingHtml, pendingIndicatorHtml] = await Promise.all([
    highlightSource(pendingSrc),
    highlightSource(pendingIndicatorSrc),
  ]);

  return {
    tokens: [buttonTokenSet],
    overview: (
      <>
        <section className="flex flex-col gap-6">
          <h2 id="examples" className="text-headline-small text-on-surface">
            Examples
          </h2>
          <ExampleViewer
            title="Variants"
            code={variants}
            html={variantsHtml}
            fileName="button-variants.tsx"
          >
            <ButtonVariants />
          </ExampleViewer>
          <ExampleViewer
            title="Sizes and shape"
            code={sizes}
            html={sizesHtml}
            fileName="button-sizes.tsx"
          >
            <ButtonSizes />
          </ExampleViewer>
          <ExampleViewer
            title="Shapes"
            code={shapesSrc}
            html={shapesSrcHtml}
            fileName="button-shapes.tsx"
          >
            <ButtonShapes />
          </ExampleViewer>
          <ExampleViewer
            title="Toggle"
            code={toggle}
            html={toggleHtml}
            fileName="button-toggle.tsx"
          >
            <ButtonToggle />
          </ExampleViewer>
          <ExampleViewer
            title="Toggle colour styles"
            code={toggleVariantsSrc}
            html={toggleVariantsSrcHtml}
            fileName="button-toggle-variants.tsx"
          >
            <ButtonToggleVariants />
          </ExampleViewer>
          <ExampleViewer title="As a link" code={link} html={linkHtml} fileName="button-link.tsx">
            <ButtonLink />
          </ExampleViewer>
          <ExampleViewer
            title="Soft-disabled"
            code={softDisabledSrc}
            html={softDisabledHtml}
            fileName="button-soft-disabled.tsx"
          >
            <ButtonSoftDisabled />
          </ExampleViewer>
          <ExampleViewer
            title="Pending"
            code={pendingSrc}
            html={pendingHtml}
            fileName="button-pending.tsx"
          >
            <ButtonPending />
          </ExampleViewer>
          <ExampleViewer
            title="Pending with another indicator"
            code={pendingIndicatorSrc}
            html={pendingIndicatorHtml}
            fileName="button-pending-indicator.tsx"
          >
            <ButtonPendingIndicator />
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
            Buttons let people take action with a single tap. Reach for a button when the action has
            a short text label; use an <InlineCode>IconButton</InlineCode> when an icon alone is
            clear, and a <InlineCode>Fab</InlineCode> for the one primary action on a screen.
          </p>
          <p className="text-body-large text-on-surface-variant">
            Pick a variant by emphasis: filled for the most important action, then elevated and
            tonal, then outlined, with text buttons for the lowest emphasis. Only one high-emphasis
            button should compete for attention in a given area.
          </p>
        </section>
        <section className="flex flex-col gap-3">
          <h2 id="usage" className="text-headline-small text-on-surface">
            Usage
          </h2>
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              Use one filled button per page or view, for its most important action; give the others
              less emphasis.
            </li>
            <li>
              Keep labels short. A label too long for its button wraps, and the button grows taller:
              to stay on one line at compact widths, use a smaller size, a shorter label, or a{' '}
              <InlineCode>ButtonGroup</InlineCode> with <InlineCode>overflow</InlineCode>.
            </li>
            <li>
              Keep a toggle&apos;s label about the same length in both states (Star / Starred), so
              the button doesn&apos;t jump in width when it changes. Pair an outlined icon with its
              filled form through <InlineCode>selectedLeadingIcon</InlineCode>.
            </li>
            <li>
              Use <InlineCode>softDisabled</InlineCode> instead of <InlineCode>disabled</InlineCode>{' '}
              for an action people should still find: it looks disabled and does nothing, but Tab
              still reaches it. Say what it waits for in visible text named by its{' '}
              <InlineCode>aria-describedby</InlineCode>. A tooltip is second best: a tap
              doesn&apos;t show it, only a long press.
            </li>
          </ul>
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
              Values follow the M3 Expressive specs and the token files where Compose&apos;s code
              overrides them: XS padding is 16px with an 8px icon gap, small text buttons have the
              same 16px padding as the other small buttons, and toggle buttons press to the same
              corners as the others (8 / 8 / 12 / 16 / 16px). Text buttons use{' '}
              <InlineCode>primary</InlineCode>.
            </li>
            <li>
              The press morph is a CSS <InlineCode>border-radius</InlineCode> transition. A plain
              button&apos;s press morph runs on the default effects spring, which never bounces, as
              Compose&apos;s <InlineCode>Button</InlineCode> does; a toggle&apos;s selection morph
              uses the fast spatial spring, as Compose&apos;s <InlineCode>ToggleButton</InlineCode>.
              A press that starts while the last morph is still settling uses the fast effects
              spring, the web&apos;s modified curve against rapid-click resonance.
            </li>
            <li>
              Selected round toggle buttons become square and selected square ones become round (the
              latter follows m3.material.io; Compose ships only round toggles). Text buttons have no
              toggle form, enforced by the types.
            </li>
            <li>
              Disabled is container <InlineCode>on-surface</InlineCode> 10% and content{' '}
              <InlineCode>on-surface-variant</InlineCode> 38% for every variant.
            </li>
            <li>
              A pressed button shows the pressed elevation (elevated level 1, filled and tonal 0)
              even while the pointer is over it.
            </li>
            <li>
              The leading and trailing space is measured from the container&apos;s edge, so the
              outlined style&apos;s outline comes out of its padding and an outlined button is the
              same size as a filled one. Change the outline width with{' '}
              <InlineCode>--m3-button-border</InlineCode>, which sets the border and the padding
              together.
            </li>
            <li>
              Buttons are at least 32, 40, 56, 96 and 136px tall (XS to XL) and grow with a large
              browser font size, as Compose&apos;s buttons do, and with a label that wraps; a
              stretching flex or grid parent doesn&apos;t make them taller. The XS and S split
              button halves grow with the font size too.
            </li>
            <li>
              A height class with a length (<InlineCode>h-12</InlineCode>) replaces the minimum of
              M, L and XL; <InlineCode>h-auto</InlineCode>, <InlineCode>h-full</InlineCode> and the
              like keep it. Behind a variant, in <InlineCode>style</InlineCode>, or at XS and S,
              pass the minimum with it (<InlineCode>md:h-12 md:min-h-0</InlineCode>).{' '}
              <InlineCode>whitespace-nowrap</InlineCode> on the button, or{' '}
              <InlineCode>truncate</InlineCode> on its label (
              <InlineCode>classNames.label</InlineCode>), keeps the label on one line.
            </li>
            <li>
              A disabled outlined button dims its outline to 10%; a selected outlined toggle has no
              outline, disabled or not.
            </li>
            <li>
              Toggles take <InlineCode>selectedLeadingIcon</InlineCode>, shown instead of{' '}
              <InlineCode>leadingIcon</InlineCode> while selected (the filled form of the outlined
              icon), so an uncontrolled toggle can swap its icon too.
            </li>
            <li>
              Under reduced motion the press and selection morphs snap to their new corners; colours
              and elevation still fade.
            </li>
            <li>
              <InlineCode>softDisabled</InlineCode> is Material Web&apos;s; Compose has no such
              parameter. A toggle keeps its selection, a link goes nowhere, and{' '}
              <InlineCode>disabled</InlineCode> wins, a <InlineCode>ButtonGroup</InlineCode>&apos;s
              too.
            </li>
            <li>
              <InlineCode>pending</InlineCode> composes M3&apos;s guidance on loading indicators in
              buttons, which defines no button prop or token: the indicator is the{' '}
              <InlineCode>LoadingIndicator</InlineCode> at the icon&apos;s size (24px at least,
              M3&apos;s minimum), in the content colour, loaded only once a button takes{' '}
              <InlineCode>pending</InlineCode>. Toggle buttons have no pending state.
            </li>
            <li>
              XS and S buttons get a 48px touch target inside the library-owned inner wrapper; it
              adds nothing to the layout height, 32 or 40px with a label on one line.
            </li>
          </ul>
        </section>
      </>
    ),
  };
}
