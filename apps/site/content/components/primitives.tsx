import type { ComponentDoc } from './doc';
import { materialShapeNames, materialShapePaths } from '@windmorph/react/primitives';
import { CodeBlock } from '@windmorph/react-pro';
import { highlightSource } from '../../lib/highlight';
import { InlineCode } from '../../components/inline-code';

/*
 * This is a conceptual reference, not a live demo page. The apps/site ESLint allowlist lets
 * the site import only the precomputed shape outlines from `@windmorph/react/primitives` (data
 * for the shape table below), so the rest of the usage is shown with string snippets fed to
 * `CodeBlock`, and there are no `apps/site/examples/primitives/*` files. `generate-props`
 * does not scan primitives either, so the page is registered with `propsComponents: []`
 * and the template renders no props table. Sections (b) live examples and (c) props are
 * therefore N/A, which the page states.
 */

const importSnippet = `import {
  // Interaction & structure
  useM3Interaction, ButtonBase, useLinkElement, LinkElement, isLinkProps, linkRel, Surface, surfaceStyles, Overlay, TouchTarget,
  // Form field parts
  FieldLabel, SupportingText, ErrorText, CharacterCounter, FieldErrorIcon,
  SelectionControl, selectionControlStyles,
  // Motion
  useM3Spring, getM3Spring, springWithVelocityToLinearEasing, springProgressWithVelocity,
  useM3SpringValue, useM3SpringValues, resample, AnimatedNumber, staggerDelays, useEntrance,
  // Overlay plumbing
  TriggerContext, useTriggerProps, usePresence, useNestedOverlayState, useCloseOnBack, closeOnBackEnabled,
  useModalOpen, useOpenPopupBoxes, useOpenSurface, type OpenSurfaceKind, PopupContainer,
  DomDirectionLocale, localeWithDirection,
  // The on-screen keyboard
  useKeyboardInset,
  // Scrolling
  useKeepPressedInPlace, useNearestReveal, useScrollRestoration, useScrollKeys,
  useSliderTouchTrack, sliderThumbInputProps, sliderArrowRaises,
  // Building your own component
  splitRootProps, pickWidgetAria, pickDescriptionAria, type RootDOMProps, type WrapperRootDOMProps, type DescriptionAria,
  splitDataAttributes, mergeDataTokens, ThemeScopeContext, generateSchemeColors, themeSelector,
  useLabels, type LabelsKey, type LabelsOf,
  // Static shapes (precomputed outlines, no shape engine)
  type MaterialShapePath, materialShapeMask, materialShapePaths,
  circleShape, cookie12SidedShape, sunnyShape, /* … one <name>Shape per shape */
  // Morph & shapes
  useM3Morph, morphPathAt, getMorph,
  RoundedPolygon, CornerRounding, Cubic, Morph,
  MaterialShapes, materialShapeNames,
  circle, pill, pillStar, rectangle, star,
  polygonToPath, morphToPath, cubicsToPath,
} from '@windmorph/react/primitives';`;

const interactionSnippet = `function MyControl() {
  const ref = useRef<HTMLButtonElement>(null);
  // Emits data-pressed / data-hovered / data-focus-visible / data-disabled and
  // owns the Compose ripple. Style those data-attributes with the token utilities.
  const { interactionProps, dataAttributes } = useM3Interaction({}, ref);
  return (
    <button ref={ref} {...interactionProps} {...dataAttributes}
      className="state-layer focus-ring rounded-corner-full ...">
      ...
    </button>
  );
}`;

const surfaceSnippet = `// Surface owns elevation + shape + container colour role (there is no Elevation
// component). ButtonBase owns button/link/toggle behaviour with useM3Interaction applied.
<Surface container="surface-container" elevation={1} className="rounded-corner-large p-4">
  <ButtonBase onPress={save}>Save</ButtonBase>
</Surface>`;

const tokensSnippet = `import { color, componentTokensCss, corner, defineComponentTokens, px } from '@windmorph/react';

// A component of your own gets its own tokens (--acme-badge-*). Their defaults read the
// M3 system tokens, so it follows every theme, mode and contrast level.
export const acmeBadgeTokens = defineComponentTokens({
  name: 'acme-badge',
  tokens: {
    container: { value: color('tertiary-container'), description: 'The fill.' },
    corner: { value: corner('small'), description: 'The corner radius.' },
    height: { value: px(24), description: 'The height.' },
  },
});

// At build time, write the variables into your stylesheet.
const css = componentTokensCss(acmeBadgeTokens);`;

const staticShapeSnippet = `import { cookie12SidedShape, materialShapeMask, materialShapePaths } from '@windmorph/react/primitives';

// One constant per shape: a bundler keeps only the outlines you import (Cookie12Sided adds
// about 0.4 kB gzipped), and none of them loads the shape engine.
const mask = materialShapeMask(cookie12SidedShape);
// Inline styles get no vendor prefix, and Chrome and Edge before 120 read only -webkit-mask-*.
<div className="size-14 bg-primary-container [mask-size:100%_100%]"
  style={{ maskImage: mask, WebkitMaskImage: mask }} />

// Picking a shape by name (a gallery, a shape picker) costs all 35 outlines (about 11 kB gzipped).
const shape = materialShapePaths[name];

// Your own outline works too: a closed SVG path in the unit square.
const notch = { name: 'Notch', path: 'M0 0H1V1L.5 .8 0 1Z' };`;

const shapeSnippet = `// Pure geometry (src/shapes): no React, no tokens. useM3Morph returns a Motion value
// of SVG path data; morphPathAt is the same as a plain function at a fixed progress.
const d = morphPathAt(['Circle', 'Flower'], 0.5, { size: 48 });

// Render morphs with overflow visible: mid-morph control points can sit ~1% outside the box.
<svg viewBox="0 0 48 48" overflow="visible"><path d={d} /></svg>`;

/** The 35 precomputed outlines, read from the library so the table never drifts. */
function ShapeTable() {
  const caption = 'Precomputed shape outlines';
  return (
    <div
      role="region"
      aria-label={caption}
      tabIndex={0}
      className="overflow-x-auto rounded-corner-large border border-outline-variant outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-secondary"
    >
      <table className="w-full text-start text-body-medium text-on-surface">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-surface-container text-label-large text-on-surface-variant">
          <tr>
            <th scope="col" className="px-4 py-3 text-start">
              Shape
            </th>
            <th scope="col" className="px-4 py-3 text-start">
              Constant
            </th>
            <th scope="col" className="px-4 py-3 text-start">
              <InlineCode>name</InlineCode>
            </th>
          </tr>
        </thead>
        <tbody>
          {materialShapeNames.map((name) => (
            <tr key={name} className="border-t border-outline-variant">
              <td className="px-4 py-2">
                <svg
                  viewBox="0 0 1 1"
                  aria-hidden="true"
                  className="size-8 fill-primary forced-colors:fill-[CanvasText]"
                >
                  <path d={materialShapePaths[name].path} />
                </svg>
              </td>
              <th scope="row" className="px-4 py-2 text-start font-plain">
                <code>{`${name[0]!.toLowerCase()}${name.slice(1)}Shape`}</code>
              </th>
              <td className="px-4 py-2 text-on-surface-variant">
                <code>{name}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Primitives reference page body (prose + string CodeBlocks; no live primitives import). */
export async function PrimitivesBody(): Promise<ComponentDoc> {
  const [importHtml, interactionHtml, surfaceHtml, tokensHtml, staticShapeHtml, shapeHtml] =
    await Promise.all([
      highlightSource(importSnippet),
      highlightSource(interactionSnippet),
      highlightSource(surfaceSnippet),
      highlightSource(tokensSnippet),
      highlightSource(staticShapeSnippet),
      highlightSource(shapeSnippet),
    ]);

  return {
    overview: (
      <>
        <section className="flex flex-col gap-3">
          <h2 id="what-primitives-are" className="text-headline-small text-on-surface">
            What primitives are
          </h2>
          <p className="text-body-large text-on-surface-variant">
            Primitives are the internal building blocks the M3 components are assembled from —
            interaction, structure, overlay plumbing and the shape/morph engine. They are also
            published from a separate <InlineCode>@windmorph/react/primitives</InlineCode> entry for
            building custom controls that must match M3 behaviour (ripple, focus ring, state layers,
            elevation, morphing shapes) without re-implementing it.
          </p>
          <p className="text-body-large text-on-surface-variant">
            Reach for primitives only when a finished component does not fit — a bespoke control, a
            new surface, a custom morphing graphic. If an M3 component (
            <InlineCode>Button</InlineCode>, <InlineCode>TextField</InlineCode>,{' '}
            <InlineCode>Dialog</InlineCode>…) covers the need, use it; it already wires these
            primitives together correctly.
          </p>
          <p className="text-body-medium text-on-surface-variant">
            Because the docs site is restricted to the public M3 entries (it imports only the
            precomputed shape outlines from primitives, for the shape table), this page has no live
            demos and no generated props table. Sections <em>Live examples</em> and <em>Props</em>{' '}
            are therefore not applicable here; the snippets below are illustrative strings. The
            authoritative API lives in the source and TSDoc under{' '}
            <InlineCode>packages/react/src/primitives.ts</InlineCode>.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 id="layer-boundaries-and-rationale" className="text-headline-small text-on-surface">
            Layer boundaries &amp; rationale
          </h2>
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              The library is built in layers, with dependencies pointing only downward (enforced by{' '}
              <InlineCode>eslint-plugin-boundaries</InlineCode>): tokens → utils → theme / motion →
              primitives → components → composites. A composite is built only from public
              components, so it may not import primitives directly; there is none at present.
              ButtonGroup, which takes the page&apos;s direction from a primitive, is a component.
            </li>
            <li>
              <InlineCode>src/shapes</InlineCode> is pure geometry that imports nothing, so both
              primitives and components may use it. Primitives are internal first; the{' '}
              <InlineCode>@windmorph/react/primitives</InlineCode> entry exposes them for advanced
              consumers, kept separate from the main M3 entry.
            </li>
            <li>
              These are not M3 components, so they carry no M3 spec guarantees — they are the
              mechanism M3 components are built from. Non-M3 finished components live instead under{' '}
              <InlineCode>@windmorph/react-pro</InlineCode>; primitives are a lower layer than that.
            </li>
          </ul>
        </section>
      </>
    ),
    api: (
      <>
        <section className="flex flex-col gap-6">
          <h2 id="the-exported-surface" className="text-headline-small text-on-surface">
            The exported surface
          </h2>
          <p className="text-body-large text-on-surface-variant">
            Everything re-exported from <InlineCode>@windmorph/react/primitives</InlineCode>,
            grouped by what it does:
          </p>
          <CodeBlock
            code={importSnippet}
            html={importHtml}
            lang="tsx"
            title="@windmorph/react/primitives"
          />
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              <InlineCode>useM3Interaction</InlineCode> — wraps React Aria{' '}
              <InlineCode>usePress</InlineCode> / <InlineCode>useHover</InlineCode> /{' '}
              <InlineCode>useFocusRing</InlineCode> and emits <InlineCode>data-pressed</InlineCode>,{' '}
              <InlineCode>data-hovered</InlineCode>, <InlineCode>data-focus-visible</InlineCode>,{' '}
              <InlineCode>data-dragged</InlineCode>, <InlineCode>data-disabled</InlineCode> and{' '}
              <InlineCode>data-selected</InlineCode>. It owns the Compose ripple (fade-in 75ms, grow
              over 225ms, fade-out 150ms), restarting a fresh ripple on every press.
            </li>
            <li>
              <InlineCode>ButtonBase</InlineCode> — unstyled button, link (
              <InlineCode>href</InlineCode> or <InlineCode>render</InlineCode>) or toggle (
              <InlineCode>toggle</InlineCode>) behaviour with{' '}
              <InlineCode>useM3Interaction</InlineCode> applied; <InlineCode>Button</InlineCode>,{' '}
              <InlineCode>IconButton</InlineCode> and the FAB only add styling on top.
            </li>
            <li>
              <InlineCode>useLinkElement</InlineCode> and <InlineCode>LinkElement</InlineCode> — a
              link for a component of your own that takes <InlineCode>href</InlineCode> and{' '}
              <InlineCode>render</InlineCode> as the library&apos;s do: the hook resolves the two,
              and the element draws the app&apos;s router link, or an{' '}
              <InlineCode>{'<a>'}</InlineCode> where there is none (where{' '}
              <InlineCode>link.routed</InlineCode> is false, spread the props of React Aria&apos;s{' '}
              <InlineCode>useLink</InlineCode> on it for an address with your base path), with your
              component&apos;s attributes, handlers and content.{' '}
              <InlineCode>isLinkProps</InlineCode> says whether props make a link, and{' '}
              <InlineCode>linkRel</InlineCode> gives a link to a new tab its{' '}
              <InlineCode>rel</InlineCode>.
            </li>
            <li>
              <InlineCode>Surface</InlineCode> (container role + elevation 0–5 + shape, with its
              variants as <InlineCode>surfaceStyles</InlineCode>),{' '}
              <InlineCode>TouchTarget</InlineCode> (48×48px hit area) and{' '}
              <InlineCode>Overlay</InlineCode> (portals an overlay into its{' '}
              <InlineCode>portalContainer</InlineCode>, else an app&apos;s React Aria{' '}
              <InlineCode>UNSAFE_PortalProvider</InlineCode> container, else the element in full
              screen when it opened, where it stays until it closes, else{' '}
              <InlineCode>body</InlineCode>; re-applies the theme attributes and{' '}
              <InlineCode>dir</InlineCode> of where it was rendered; leaves behind the trigger and
              group contexts it was opened from; and as it closes, with focus inside it or in an
              overlay opened from it, gives focus back to where it was before it opened without
              passing through the page).
            </li>
            <li>
              Field parts (<InlineCode>FieldLabel</InlineCode>,{' '}
              <InlineCode>SupportingText</InlineCode>, <InlineCode>ErrorText</InlineCode> with the{' '}
              <InlineCode>alert</InlineCode> role, <InlineCode>CharacterCounter</InlineCode> read as
              its <InlineCode>label</InlineCode>, and the named{' '}
              <InlineCode>FieldErrorIcon</InlineCode>) and <InlineCode>SelectionControl</InlineCode>{' '}
              (the shared Checkbox / Radio / Switch control, with its variants as{' '}
              <InlineCode>selectionControlStyles</InlineCode>).
            </li>
            <li>
              <InlineCode>useM3Spring</InlineCode> and <InlineCode>getM3Spring</InlineCode> (an M3
              spring, such as spatial fast, as Motion transition options:{' '}
              <InlineCode>useM3Spring</InlineCode> from the active motion scheme,{' '}
              <InlineCode>getM3Spring</InlineCode> from a scheme you name; both are also in the main
              entry), and for a transition that continues a gesture (a panel released mid-drag keeps
              its speed): <InlineCode>springWithVelocityToLinearEasing</InlineCode> (a spring token
              and a starting velocity, in whole distances per second towards the target, as a CSS{' '}
              <InlineCode>linear()</InlineCode> easing and its settle duration in ms) and{' '}
              <InlineCode>springProgressWithVelocity</InlineCode> (that spring&apos;s progress, 0 to
              1, at a time in seconds), as the bottom sheet settles after a drag.
            </li>
            <li>
              Motion on values, on the theme&apos;s springs:{' '}
              <InlineCode>useM3SpringValue</InlineCode> (a Motion value that springs to each new
              target from where it is and at the speed it has, so a new target mid-move doesn&apos;t
              restart it), <InlineCode>useM3SpringValues</InlineCode> (a list of numbers that moves
              as one, each keeping its speed; a list of another length starts from the old one read
              at the new places with <InlineCode>resample</InlineCode>, so a line of 7 points
              becomes one of 84 by moving, or, given <InlineCode>keys</InlineCode>, is matched by
              name, so a sliding window&apos;s kept elements carry on and new ones start at{' '}
              <InlineCode>rest</InlineCode>), <InlineCode>AnimatedNumber</InlineCode> (a number that
              counts between values, formatted in the page&apos;s locale or by your function;
              assistive technology reads only the value it settles on, and its box keeps that
              width), <InlineCode>staggerDelays</InlineCode> (when each of a row&apos;s items starts
              an entrance: the times a spring of the count passes it, as the FAB menu staggers, so
              any number of items arrives within one spring&apos;s time) and{' '}
              <InlineCode>useEntrance</InlineCode> (plays an entrance once, as an element first
              comes into view, and never for content on screen as the page hydrates; when the page
              is printed it enters, committed before the print is laid out, and reports itself out
              of view until the print ends, so what you render from <InlineCode>entered</InlineCode>{' '}
              prints in its final state). A delay waits only from rest: a value already moving turns
              to its new target at once. Under reduced motion a spatial value or list and a number
              change at once, an effects value keeps its fade, and{' '}
              <InlineCode>useEntrance</InlineCode> is always entered, so nothing waits in its start
              state to jump in. A print runs no frames, so a mark drawn from a Motion value needs
              its resting geometry in CSS under <InlineCode>@media print</InlineCode>, as{' '}
              <InlineCode>AnimatedNumber</InlineCode> prints its final value.
            </li>
            <li>
              <InlineCode>TriggerContext</InlineCode> (an overlay trigger hands its press handler
              and ARIA to a button-like child) and <InlineCode>useTriggerProps</InlineCode> (a
              trigger of your own merges its props into an enclosing trigger&apos;s, so triggers
              nest), <InlineCode>usePresence</InlineCode> (keeps an overlay mounted until its exit
              transition ends), and <InlineCode>DomDirectionLocale</InlineCode> /{' '}
              <InlineCode>localeWithDirection</InlineCode> (give React Aria the keyboard direction
              of the DOM, also when a <InlineCode>dir</InlineCode> changes while the page is open,
              without changing the app&apos;s language).
            </li>
            <li>
              <InlineCode>useRevealEntering</InlineCode>, <InlineCode>toAriaPlacement</InlineCode>{' '}
              and <InlineCode>closedByOverlayOptions</InlineCode> (the pieces an anchored overlay
              shares: its reveal, its side in right to left, and what closes it), and{' '}
              <InlineCode>useCloseOnBack</InlineCode> (Back closes an overlay of your own: a modal
              one adds a history entry for the same address while it&apos;s open, a non-modal one
              takes Android&apos;s back gesture through a CloseWatcher; pass it the overlay&apos;s{' '}
              <InlineCode>closedBy</InlineCode>, and with <InlineCode>&quot;none&quot;</InlineCode>{' '}
              Back keeps the page but holds the overlay open), with{' '}
              <InlineCode>closeOnBackEnabled</InlineCode> (whether Back takes part for a{' '}
              <InlineCode>closeOnBack</InlineCode> and <InlineCode>closedBy</InlineCode>).
            </li>
            <li>
              <InlineCode>useNestedOverlayState</InlineCode> (the state to give React Aria&apos;s{' '}
              <InlineCode>useModalOverlay</InlineCode> or <InlineCode>usePopover</InlineCode> in the
              content of an <InlineCode>Overlay</InlineCode>, so an overlay of your own inside a
              dialog stays on top and closes first on Escape, also after an{' '}
              <InlineCode>&lt;Activity&gt;</InlineCode> hides and shows them). Call it in a
              component inside the <InlineCode>Overlay</InlineCode>, and keep the state itself for
              what you render.
            </li>
            <li>
              <InlineCode>useModalOpen</InlineCode> and <InlineCode>useOpenPopupBoxes</InlineCode>{' '}
              (what is open over the page, for something of your own that floats over it, such as a
              small video in the browser&apos;s top layer: whether a dialog, a modal sheet or a
              native <InlineCode>&lt;dialog&gt;</InlineCode> is open, and the box in the window of
              each open menu, list of options and other popup, as it moves). Give both a ref to your
              element: a dialog that holds it doesn&apos;t count, nor does what is drawn inside it.{' '}
              <InlineCode>useOpenSurface</InlineCode> counts an overlay of your own among them.{' '}
              <InlineCode>PopupContainer</InlineCode> draws the menus, lists, docked pickers and
              tooltips opened from inside it into your element, over which they&apos;d otherwise not
              be seen. A dialog or a modal sheet still goes over the page, and so does an{' '}
              <InlineCode>Overlay</InlineCode> of your own with <InlineCode>modal</InlineCode>.
            </li>
            <li>
              <InlineCode>useKeepPressedInPlace</InlineCode> (keeps the item a person pressed still
              on screen while an open item above it folds, by scrolling its scroller as much as the
              fold on every frame, as the List&apos;s tree grid does; pair it with{' '}
              <InlineCode>overflow-anchor: none</InlineCode> on the folding parts).
            </li>
            <li>
              <InlineCode>useReorder</InlineCode> (the engine of a list whose rows a person puts in
              order: a drag from a row&apos;s handle that the row follows while the rows it passes
              slide aside, moves by action, a cancel, rows that can&apos;t move, and scrolling near
              an edge; it has no look and no words of its own, and calls{' '}
              <InlineCode>onReorder</InlineCode> once a move lands). Merge{' '}
              <InlineCode>handleProps()</InlineCode>&apos;s <InlineCode>style</InlineCode> (its{' '}
              <InlineCode>touch-action: none</InlineCode> keeps a finger on the handle from
              scrolling the page). The <InlineCode>slide</InlineCode> adds to a row&apos;s own
              transitions, and the hook leaves reduced motion to you: give it a duration that
              resolves to 0 there (a motion token does), or no slide.
            </li>
            <li>
              <InlineCode>useKeyboardInset</InlineCode> (how far the on-screen keyboard covers the
              bottom of the window, in px, followed as it opens and closes, from the visual viewport
              or, where the page lays the keyboard over its content with the VirtualKeyboard API,
              the keyboard&apos;s own size; 0 with no keyboard or a zoomed page), for a panel that
              sits above the keyboard or takes its place, as the bottom sheet does.
            </li>
            <li>
              <InlineCode>usePageHeight</InlineCode> (measures the page shown in a surface whose
              pages replace each other, in the same commit as the page changes, so the
              surface&apos;s height springs from the old page&apos;s from the first frame, as the
              Menu&apos;s submenus in place do).
            </li>
            <li>
              <InlineCode>formatClock</InlineCode> and <InlineCode>formatDurationWords</InlineCode>{' '}
              (a media&apos;s length as a clock in the locale&apos;s digits, &quot;4:12&quot; or
              &quot;1:02:03&quot;, and in its words, &quot;4 minutes, 12 seconds&quot;, as{' '}
              <InlineCode>ListItemVideo</InlineCode> says it).
            </li>
            <li>
              <InlineCode>useNearestReveal</InlineCode> (give it the element a React Aria collection
              hook was given, such as a grid that scrolls inside a box of its own: arrow keys then
              bring the next item into view without first centring the whole collection, so the page
              moves only as far as the item needs, as in the List and Tabs).
            </li>
            <li>
              <InlineCode>useSliderTouchTrack</InlineCode> (wraps React Aria&apos;s{' '}
              <InlineCode>useSlider</InlineCode> track props so touch and pen take a slider of your
              own as the Slider&apos;s do: a tap sets the value as the finger lifts, a drag starts
              after 8px along the track, and a swipe across it scrolls the page instead of moving
              the value), with <InlineCode>sliderThumbInputProps</InlineCode> (React Aria&apos;s
              thumb input props made right for assistive technology: named by a visible label, no
              empty descriptions, a screen reader&apos;s change committed as a key&apos;s) and{' '}
              <InlineCode>sliderArrowRaises</InlineCode> (which arrow keys raise the value, mirrored
              right to left).
            </li>
            <li>
              <InlineCode>useScrollRestoration</InlineCode> and{' '}
              <InlineCode>useScrollKeys</InlineCode>, for a page that is a pane scrolling by itself,
              as in the app frame block. Browsers restore only the window&apos;s scroll, so the
              first keeps the pane&apos;s position for each page (<InlineCode>pageKey</InlineCode>,
              your router&apos;s path and query) and brings it back on back, forward and reload,
              holding it while content arrives. It takes a page&apos;s position as the person leaves
              it and as it starts listening, which covers a link pressed before the page has
              hydrated, and a reloaded page the person scrolled before then stays where they put it.
              A new key starts at the top, so a change of the query alone (a filter, a sort) does
              too; leave out of the key what shouldn&apos;t. The second sends Page Down, End, Space
              and the arrows to the pane while nothing has focus (unless the person last pressed in
              another scrolling element, which keeps them), and returns the{' '}
              <InlineCode>tabIndex</InlineCode> for it: a tab stop only on a page with nothing of
              its own that takes focus. Call both in a component that stays mounted as the pages
              change, such as a layout. Both follow the element behind the ref, so a frame can leave
              its pane out on some pages, or put another in its place, while the component that
              calls the hooks stays mounted.
            </li>
            <li>
              The morph engine (<InlineCode>useM3Morph</InlineCode>,{' '}
              <InlineCode>morphPathAt</InlineCode>, <InlineCode>getMorph</InlineCode>) and the shape
              library: <InlineCode>RoundedPolygon</InlineCode>,{' '}
              <InlineCode>CornerRounding</InlineCode>, <InlineCode>Cubic</InlineCode>,{' '}
              <InlineCode>Morph</InlineCode>, the 35 <InlineCode>MaterialShapes</InlineCode> (with{' '}
              <InlineCode>materialShapeNames</InlineCode>), the shape builders (
              <InlineCode>circle</InlineCode>, <InlineCode>pill</InlineCode>,{' '}
              <InlineCode>pillStar</InlineCode>, <InlineCode>rectangle</InlineCode>,{' '}
              <InlineCode>star</InlineCode>) and the path serialisers (
              <InlineCode>polygonToPath</InlineCode>, <InlineCode>morphToPath</InlineCode>,{' '}
              <InlineCode>cubicsToPath</InlineCode>).
            </li>
            <li>
              <InlineCode>useLabels</InlineCode>, for a component of your own that shows words: it
              gives the component&apos;s English defaults, then the words a{' '}
              <InlineCode>LabelsProvider</InlineCode> above gives its key, then its own{' '}
              <InlineCode>labels</InlineCode> prop. Add the key to{' '}
              <InlineCode>WindmorphLabels</InlineCode> by declaration merging (
              <InlineCode>LabelsKey</InlineCode> and <InlineCode>LabelsOf</InlineCode> are its key
              and words types), as Windmorph Pro does for its components.
            </li>
            <li>
              For a component of your own: <InlineCode>splitRootProps</InlineCode> and its{' '}
              <InlineCode>RootDOMProps</InlineCode> type (put <InlineCode>data-*</InlineCode>,{' '}
              <InlineCode>aria-*</InlineCode> other than the naming ones, global attributes such as{' '}
              <InlineCode>title</InlineCode> and pointer events on the root when the rest go to a
              React Aria hook, as the core components do; with{' '}
              <InlineCode>{'{ wrapper: true }'}</InlineCode>, for a root that wraps the labelled
              element, the attributes that describe that element (
              <InlineCode>aria-controls</InlineCode>, <InlineCode>aria-expanded</InlineCode>,{' '}
              <InlineCode>aria-invalid</InlineCode> …) stay with it too, typed by{' '}
              <InlineCode>WrapperRootDOMProps</InlineCode>, as do the description attributes React
              Aria&apos;s hooks don&apos;t forward (<InlineCode>DescriptionAria</InlineCode>:{' '}
              <InlineCode>aria-description</InlineCode>,{' '}
              <InlineCode>aria-roledescription</InlineCode> and the braille labels), and{' '}
              <InlineCode>pickWidgetAria</InlineCode> hands over the ones a React Aria hook
              doesn&apos;t forward, <InlineCode>pickDescriptionAria</InlineCode> only the
              description ones, for an element whose widget attributes you set yourself; the
              result&apos;s <InlineCode>rest</InlineCode> is typed by what stays in it, for a
              wrapper or not), <InlineCode>splitDataAttributes</InlineCode> (only the{' '}
              <InlineCode>data-*</InlineCode> props), <InlineCode>mergeDataTokens</InlineCode> (adds
              your own token set after a component's, as the core components do with a{' '}
              <InlineCode>data-tokens</InlineCode> they are given),{' '}
              <InlineCode>ThemeScopeContext</InlineCode> (the theme of the nearest{' '}
              <InlineCode>ThemeProvider</InlineCode> or <InlineCode>ThemeScope</InlineCode>, to
              provide one for a subtree), <InlineCode>generateSchemeColors</InlineCode> (every
              colour role as a hex value, for checks such as contrast) and{' '}
              <InlineCode>themeSelector</InlineCode> (the selector of one theme, contrast level and
              mode in the theme CSS, for values of your own that follow the themes as the colour
              roles do, scoped themes and the system mode included).
            </li>
            <li>
              Static shapes: the 35 M3 Expressive shapes precomputed as outlines, one{' '}
              <InlineCode>MaterialShapePath</InlineCode> constant each (
              <InlineCode>circleShape</InlineCode> … <InlineCode>heartShape</InlineCode>: a{' '}
              <InlineCode>name</InlineCode> and SVG <InlineCode>path</InlineCode> data in the unit
              square, 3 decimals), <InlineCode>materialShapePaths</InlineCode> (all of them by name)
              and <InlineCode>materialShapeMask(shape)</InlineCode> (an outline as a CSS{' '}
              <InlineCode>mask-image</InlineCode>: an SVG <InlineCode>data:</InlineCode> URI in a 1
              × 1 box, so with <InlineCode>mask-size: 100% 100%</InlineCode> one outline serves
              every size). None of them loads the shape engine.
            </li>
          </ul>
        </section>

        <section className="flex flex-col gap-6">
          <h2 id="usage" className="text-headline-small text-on-surface">
            Usage
          </h2>
          <p className="text-body-large text-on-surface-variant">
            Interaction and structure: <InlineCode>useM3Interaction</InlineCode> gives a plain
            element M3 interaction state, and the token utilities (
            <InlineCode>state-layer</InlineCode>, <InlineCode>focus-ring</InlineCode>) draw it on
            the background layer with no child elements, so consumer layout can never break it
            (architecture §10).
          </p>
          <CodeBlock
            code={interactionSnippet}
            html={interactionHtml}
            lang="tsx"
            title="useM3Interaction"
          />
          <CodeBlock
            code={surfaceSnippet}
            html={surfaceHtml}
            lang="tsx"
            title="Surface + ButtonBase"
          />
          <h3 id="static-shapes" className="text-title-large text-on-surface">
            Static shapes
          </h3>
          <p className="text-body-large text-on-surface-variant">
            A shape that never moves (an avatar, an icon container) needs only its outline, so the
            outlines are computed once at build time and exported as constants. Import the constant
            for each shape you draw: a bundler drops the others, and no shape engine loads. Import{' '}
            <InlineCode>materialShapePaths</InlineCode> only to pick a shape by name, since it holds
            all 35. The outlines aren&apos;t mirrored in right-to-left layouts, as in Compose: the
            shapes are glyph-like, not directional.
          </p>
          <CodeBlock
            code={staticShapeSnippet}
            html={staticShapeHtml}
            lang="tsx"
            title="Static shapes"
          />
          <ShapeTable />
          <p className="text-body-large text-on-surface-variant">
            Morphing shapes: the shape library is pure geometry ported from{' '}
            <InlineCode>androidx.graphics.shapes</InlineCode> and Compose&apos;s{' '}
            <InlineCode>MaterialShapes</InlineCode>. It imports nothing from the rest of the
            library, so primitives and components can both use it.
          </p>
          <CodeBlock code={shapeSnippet} html={shapeHtml} lang="tsx" title="Shapes & morphing" />
        </section>

        <section className="flex flex-col gap-6">
          <h2 id="your-own-components-tokens" className="text-headline-small text-on-surface">
            Your own component&apos;s tokens
          </h2>
          <p className="text-body-large text-on-surface-variant">
            A component built on primitives can have tokens like the library&apos;s own.{' '}
            <InlineCode>defineComponentTokens</InlineCode> names them, and the value helpers write
            each default from a system token: <InlineCode>color</InlineCode>,{' '}
            <InlineCode>colorAt</InlineCode>, <InlineCode>corner</InlineCode>,{' '}
            <InlineCode>px</InlineCode>, <InlineCode>spring</InlineCode>,{' '}
            <InlineCode>typescale</InlineCode> and <InlineCode>typeTokens</InlineCode>. They come
            from the main entry, with <InlineCode>componentTokensCss</InlineCode>, which writes the
            CSS.
          </p>
          <CodeBlock
            code={tokensSnippet}
            html={tokensHtml}
            lang="ts"
            title="acme-badge-tokens.ts"
          />
        </section>
      </>
    ),
  };
}
