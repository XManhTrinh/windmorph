import { menuTokenSet } from '@windmorph/react';
import type { ComponentDoc } from './doc';
import { ExampleViewer } from '../../components/example-viewer';
import { readExampleSource } from '../../lib/example-source';
import { highlightSource } from '../../lib/highlight';
import { InlineCode } from '../../components/inline-code';
import { lazyExample } from '../../lib/lazy-example';

const MenuBasic = lazyExample('menu/menu-basic', 'MenuBasic');
const MenuContext = lazyExample('menu/menu-context', 'MenuContext');
const MenuInstant = lazyExample('menu/menu-instant', 'MenuInstant');
const MenuSelection = lazyExample('menu/menu-selection', 'MenuSelection');
const MenuChoices = lazyExample('menu/menu-choices', 'MenuChoices');
const MenuSetting = lazyExample('menu/menu-setting', 'MenuSetting');
const MenuSheet = lazyExample('menu/menu-sheet', 'MenuSheet');
const MenuSubmenu = lazyExample('menu/menu-submenu', 'MenuSubmenu');
const MenuLayouts = lazyExample('menu/menu-layouts', 'MenuLayouts');
const MenuContainerPadding = lazyExample('menu/menu-container-padding', 'MenuContainerPadding');
const MenuDensityExample = lazyExample('menu/menu-density', 'MenuDensity');
const MenuLinks = lazyExample('menu/menu-links', 'MenuLinks');
const MenuPlayerSettings = lazyExample('menu/menu-player-settings', 'MenuPlayerSettings');

/** Menu page body: grouped actions, single selection, submenus and a context menu. */
export async function MenuBody(): Promise<ComponentDoc> {
  const [basic, selection, submenu, context, sheet, instant] = await Promise.all([
    readExampleSource('menu/menu-basic.tsx'),
    readExampleSource('menu/menu-selection.tsx'),
    readExampleSource('menu/menu-submenu.tsx'),
    readExampleSource('menu/menu-context.tsx'),
    readExampleSource('menu/menu-sheet.tsx'),
    readExampleSource('menu/menu-instant.tsx'),
  ]);
  const [basicHtml, selectionHtml, submenuHtml, contextHtml, sheetHtml, instantHtml] =
    await Promise.all([
      highlightSource(basic),
      highlightSource(selection),
      highlightSource(submenu),
      highlightSource(context),
      highlightSource(sheet),
      highlightSource(instant),
    ]);

  const layouts = await readExampleSource('menu/menu-layouts.tsx');
  const layoutsHtml = await highlightSource(layouts);
  const containerPadding = await readExampleSource('menu/menu-container-padding.tsx');
  const containerPaddingHtml = await highlightSource(containerPadding);

  const densitySource = await readExampleSource('menu/menu-density.tsx');
  const densityHtml = await highlightSource(densitySource);
  const links = await readExampleSource('menu/menu-links.tsx');
  const linksHtml = await highlightSource(links);
  const choices = await readExampleSource('menu/menu-choices.tsx');
  const choicesHtml = await highlightSource(choices);
  const setting = await readExampleSource('menu/menu-setting.tsx');
  const settingHtml = await highlightSource(setting);
  const player = await readExampleSource('menu/menu-player-settings.tsx');
  const playerHtml = await highlightSource(player);
  return {
    tokens: [menuTokenSet],
    overview: (
      <>
        <section className="flex flex-col gap-6">
          <h2 id="examples" className="text-headline-small text-on-surface">
            Examples
          </h2>
          <ExampleViewer
            title="Grouped actions"
            code={basic}
            html={basicHtml}
            fileName="menu-basic.tsx"
          >
            <MenuBasic />
          </ExampleViewer>
          <ExampleViewer
            title="Dividers and gaps"
            code={layouts}
            html={layoutsHtml}
            fileName="menu-layouts.tsx"
          >
            <MenuLayouts />
          </ExampleViewer>
          <ExampleViewer
            title="Single selection (vibrant)"
            code={selection}
            html={selectionHtml}
            fileName="menu-selection.tsx"
          >
            <MenuSelection />
          </ExampleViewer>
          <ExampleViewer
            title="Choices beside actions"
            code={choices}
            html={choicesHtml}
            fileName="menu-choices.tsx"
          >
            <MenuChoices />
          </ExampleViewer>
          <ExampleViewer
            title="An on/off setting"
            code={setting}
            html={settingHtml}
            fileName="menu-setting.tsx"
          >
            <MenuSetting />
          </ExampleViewer>
          <ExampleViewer
            title="Submenus"
            code={submenu}
            html={submenuHtml}
            fileName="menu-submenu.tsx"
          >
            <MenuSubmenu />
          </ExampleViewer>
          <ExampleViewer
            title="Submenus in place, inside a video player"
            code={player}
            html={playerHtml}
            fileName="menu-player-settings.tsx"
          >
            <MenuPlayerSettings />
          </ExampleViewer>
          <ExampleViewer
            title="Links and downloads"
            code={links}
            html={linksHtml}
            fileName="menu-links.tsx"
          >
            <MenuLinks />
          </ExampleViewer>
          <ExampleViewer
            title="Context menu"
            code={context}
            html={contextHtml}
            fileName="menu-context.tsx"
          >
            <MenuContext />
          </ExampleViewer>
          <ExampleViewer
            title="A bottom sheet on phones"
            code={sheet}
            html={sheetHtml}
            fileName="menu-sheet.tsx"
          >
            <MenuSheet />
          </ExampleViewer>
          <ExampleViewer
            title="Instant menus for a dense desktop menu bar"
            code={instant}
            html={instantHtml}
            fileName="menu-instant.tsx"
          >
            <MenuInstant />
          </ExampleViewer>
          <ExampleViewer
            title="Space from the window's edges"
            code={containerPadding}
            html={containerPaddingHtml}
            fileName="menu-container-padding.tsx"
          >
            <MenuContainerPadding />
          </ExampleViewer>
          <ExampleViewer
            title="Density"
            code={densitySource}
            html={densityHtml}
            fileName="menu-density.tsx"
          >
            <MenuDensityExample />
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
            A menu shows a temporary list of choices anchored to the button that opened it. Use it
            for actions or options that don&apos;t need to be visible all the time; for a persistent
            list of items use a <InlineCode>List</InlineCode>, and for choosing one value in a form
            use a selection control.
          </p>
          <p className="text-body-large text-on-surface-variant">
            A <InlineCode>Menu</InlineCode> must sit inside a <InlineCode>MenuTrigger</InlineCode>{' '}
            (trigger first, menu second), or a <InlineCode>ContextMenuTrigger</InlineCode> for a
            context menu. Items are <InlineCode>MenuItem</InlineCode>s, optionally gathered into{' '}
            <InlineCode>MenuGroup</InlineCode>s; both are identified by a React{' '}
            <InlineCode>key</InlineCode>. A <InlineCode>SubmenuTrigger</InlineCode> gives an item a
            submenu. The <InlineCode>variant</InlineCode> is <InlineCode>standard</InlineCode> or{' '}
            <InlineCode>vibrant</InlineCode>.
          </p>
          <p className="text-body-large text-on-surface-variant">
            An item that opens a page or a file takes <InlineCode>href</InlineCode> (with{' '}
            <InlineCode>target</InlineCode>, <InlineCode>rel</InlineCode> and{' '}
            <InlineCode>download</InlineCode>) instead of running it from{' '}
            <InlineCode>onAction</InlineCode>: it becomes a real link with the item&apos;s look and
            keys, so people can open it in a new tab or copy and save its address, and following it
            closes the menu. <InlineCode>render</InlineCode> takes your router&apos;s own link
            instead, with its options; in Next.js <InlineCode>href</InlineCode> is drawn by{' '}
            <InlineCode>next/link</InlineCode> too, and prefetches when the menu opens. A disabled
            item, or one that opens a submenu, isn&apos;t a link.
          </p>
          <p className="text-body-large text-on-surface-variant">
            Groups are set apart by dividers on one surface (
            <InlineCode>layout=&quot;divider&quot;</InlineCode>, the default, as M3 recommends on
            the web) or by 2px gaps between separate surfaces (
            <InlineCode>layout=&quot;gap&quot;</InlineCode>). M3 doesn&apos;t use gaps in menus that
            scroll, so a gap menu that has to scroll switches to dividers.{' '}
            <InlineCode>density</InlineCode> (0 to −3) tightens items for dense desktop layouts;
            left out, a menu takes the density of its <InlineCode>ThemeProvider</InlineCode> or{' '}
            <InlineCode>ThemeScope</InlineCode> (see Theming).
          </p>
          <p className="text-body-large text-on-surface-variant">
            <InlineCode>presentation=&quot;auto&quot;</InlineCode> opens the menu in a bottom sheet
            on compact windows (below 600px wide) and anchored to its trigger on larger ones;{' '}
            <InlineCode>&quot;sheet&quot;</InlineCode> always uses the sheet, which opens at the
            menu&apos;s own height (up to the window). In a sheet, a submenu replaces the
            menu&apos;s content, below a back button (<InlineCode>labels.back</InlineCode>).
          </p>
        </section>
        <section className="flex flex-col gap-3">
          <h2 id="an-on-off-setting" className="text-headline-small text-on-surface">
            An on/off setting
          </h2>
          <p className="text-body-large text-on-surface-variant">
            For one setting beside a menu&apos;s actions (&quot;Active status&quot; in an account
            menu), give its item <InlineCode>control=&quot;checkbox&quot;</InlineCode> with{' '}
            <InlineCode>checked</InlineCode> and <InlineCode>onCheckedChange</InlineCode> (or{' '}
            <InlineCode>defaultChecked</InlineCode>). It&apos;s a checkbox item with a state of its
            own, in any menu: drawn as M3&apos;s selected item with its check, toggled by a press,
            Enter or Space with the menu kept open, and never part of the menu&apos;s or its
            group&apos;s selection. The menu&apos;s <InlineCode>onAction</InlineCode> still runs
            with its key, after <InlineCode>onCheckedChange</InlineCode>. A menu or submenu unmounts
            its items as it closes, so keep the setting in your state and pass{' '}
            <InlineCode>checked</InlineCode>.
          </p>
          <p className="text-body-large text-on-surface-variant">
            For choices that belong together, use a <InlineCode>MenuGroup</InlineCode> with a{' '}
            <InlineCode>selectionMode</InlineCode> instead. Don&apos;t put a{' '}
            <InlineCode>Switch</InlineCode> or a button inside an item: M3 asks for one action per
            item, and a control inside one is a second, hidden from assistive tech. An item with{' '}
            <InlineCode>control</InlineCode> can&apos;t be a link or open a submenu.
          </p>
        </section>
        <section className="flex flex-col gap-3">
          <h2 id="submenus-beside-or-in-place" className="text-headline-small text-on-surface">
            Submenus beside or in place
          </h2>
          <p className="text-body-large text-on-surface-variant">
            By default a submenu opens beside its item without covering it, as M3 shows (
            <InlineCode>submenuPresentation=&quot;beside&quot;</InlineCode>). Use it for app menus,
            toolbars and context menus with room around them.
          </p>
          <p className="text-body-large text-on-surface-variant">
            <InlineCode>submenuPresentation=&quot;replace&quot;</InlineCode> shows a submenu in
            place of the menu instead, on the same surface, below a back button and its item&apos;s
            label, as a sheet does. Use it for a menu confined to a small surface: a video
            player&apos;s settings, a card, a narrow panel. The surface keeps its corner and its
            side of the trigger, and its height follows each page; hovering never opens a page.
            Escape, the back arrow and the back button go back one page, and Escape on the first
            page closes the menu. It extends M3, which shows submenus beside their item only.
          </p>
          <p className="text-body-large text-on-surface-variant">
            Pages fade in by default; <InlineCode>submenuTransition=&quot;slide&quot;</InlineCode>{' '}
            slides each one in 30px from the end edge going forward and from the start edge going
            back, M3&apos;s forward and backward pattern. On a submenu&apos;s own{' '}
            <InlineCode>Menu</InlineCode>, <InlineCode>afterSelect=&quot;back&quot;</InlineCode>{' '}
            makes a choice return to the page that opened it, which shows the new choice, rather
            than close the menu: right for a settings page whose choice is all it&apos;s for. Space
            keeps the page open either way, and an action still closes the whole menu.
          </p>
        </section>
        <section className="flex flex-col gap-3">
          <h2 id="opening-inside-an-element" className="text-headline-small text-on-surface">
            Opening inside an element
          </h2>
          <p className="text-body-large text-on-surface-variant">
            <InlineCode>portalContainer</InlineCode> opens the menu inside an element instead of{' '}
            <InlineCode>body</InlineCode>: a player, so the menu opens over the picture, moves with
            the player and shows in full screen with it, opened before or after. The menu is kept
            within the element, <InlineCode>containerPadding</InlineCode> from its edges, flipping
            and shifting inside it, and it&apos;s placed again when the element resizes. It keeps
            the theme, density and direction of where it&apos;s declared.
          </p>
          <p className="text-body-large text-on-surface-variant">
            Pass the element from a callback ref kept in state, give it{' '}
            <InlineCode>position: relative</InlineCode>, and keep the trigger inside it or along its
            edge: a menu can&apos;t move past its trigger, so with the trigger outside it can only
            be kept within the element sideways. The element must draw its children, so pass the
            player around a <InlineCode>&lt;video&gt;</InlineCode>, never the video itself. A bottom
            sheet still opens over the window.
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
              The Expressive grouped menu (Compose&apos;s <InlineCode>Menu.kt</InlineCode>) is the{' '}
              <InlineCode>gap</InlineCode> layout: each group is its own surface at elevation 2, 2px
              apart; loose items form implicit groups. The default <InlineCode>divider</InlineCode>{' '}
              layout follows the M3 spec for the web.
            </li>
            <li>
              Items follow the M3 Menu token files rather than Compose&apos;s code: labels are{' '}
              <InlineCode>body-large</InlineCode>, with 16px of padding at each side, a 12px gap
              after the leading icon and <InlineCode>label-small</InlineCode> trailing text (the
              shortcut). Compose draws <InlineCode>label-large</InlineCode> labels with 12px of
              padding and an 8px gap on touch. Select&apos;s and Autocomplete&apos;s option lists
              share these items. Group headings start in line with the items&apos; content, where
              Compose starts them 12px from the group&apos;s edge.
            </li>
            <li>
              Submenus aren&apos;t in Compose. While one is open, the focused menu takes 24px
              corners and the other 8px (the SegmentedMenu active and inactive shapes), as the M3
              spec describes. Shown in place (<InlineCode>submenuPresentation</InlineCode>), only
              one page shows, so the surface keeps its resting corner.
            </li>
            <li>
              The menu is revealed along one axis from its anchored edge as it fades in, instead of
              Compose&apos;s uniform 80% scale, which the M3 motion spec avoids.
            </li>
            <li>
              <InlineCode>standard</InlineCode> uses <InlineCode>surface-container-low</InlineCode>{' '}
              and selects with <InlineCode>tertiary-container</InlineCode>;{' '}
              <InlineCode>vibrant</InlineCode> is <InlineCode>tertiary-container</InlineCode> with
              icons turning <InlineCode>tertiary</InlineCode> on interaction and selects with{' '}
              <InlineCode>tertiary</InlineCode>. In a bottom sheet a menu shows the{' '}
              <InlineCode>standard</InlineCode> colours whatever its variant, since it lies on the
              sheet&apos;s own surface.
            </li>
            <li>
              An item with <InlineCode>control=&quot;checkbox&quot;</InlineCode> is Compose&apos;s{' '}
              <InlineCode>CheckableDropdownMenuItem</InlineCode>: the selected colours and shape,
              and the check, while on. Like Compose, it draws no switch.
            </li>
            <li>
              In a selectable menu an item with no leading icon grows a check in (grid{' '}
              <InlineCode>0fr → 1fr</InlineCode>) when selected, as in Compose.
            </li>
            <li>
              <InlineCode>placement</InlineCode> defaults to <InlineCode>bottom-start</InlineCode>{' '}
              with no offset; because React Aria resolves start / end from its locale, the menu
              converts them to physical sides from the trigger&apos;s computed direction.
            </li>
            <li>
              A focus fix cancels the trigger&apos;s follow-up <InlineCode>mousedown</InlineCode> so
              focus stays inside the menu after a mouse open.
            </li>
          </ul>
        </section>
      </>
    ),
  };
}
