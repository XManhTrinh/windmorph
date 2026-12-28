import type { ComponentDoc } from './doc';
import { emojiPickerTokenSet } from '@windmorph/react-pro/emoji-picker';
import { TokenTable } from '../../components/token-table';
import { InlineCode } from '../../components/inline-code';
import { CodeList, exampleSection } from './example-list';

const TEXT = 'text-body-large text-on-surface-variant';
const LIST = `flex flex-col gap-2 ps-5 ${TEXT} [&>li]:list-disc`;
const HEADING = 'text-headline-small text-on-surface';
const SECTION = 'flex flex-col gap-3';

const SLOTS = [
  'root',
  'header',
  'search',
  'tabs',
  'tab',
  'scroller',
  'grid',
  'section',
  'heading',
  'row',
  'cell',
  'status',
  'footer',
  'preview',
  'skinTone',
  'fallback',
];
const TRIGGER_SLOTS = ['button', 'popover', 'sheet', 'docked', 'picker'];

/** EmojiPicker page body: examples, when to use it, where it shows, data, storage and tokens. */
export async function EmojiPickerBody(): Promise<ComponentDoc> {
  const overview = await exampleSection([
    {
      title: 'The panel on its own',
      file: 'emoji-picker/emoji-picker-panel',
      name: 'EmojiPickerPanel',
    },
    {
      title: 'In a message field',
      file: 'emoji-picker/emoji-picker-message-field',
      name: 'EmojiPickerMessageField',
    },
    {
      title: 'Suggested while typing, after a colon',
      file: 'emoji-picker/emoji-picker-suggestions',
      name: 'EmojiPickerSuggestions',
    },
    {
      title: 'A one-off pick, closed on select',
      file: 'emoji-picker/emoji-picker-status',
      name: 'EmojiPickerStatus',
    },
    {
      title: 'Custom emoji',
      file: 'emoji-picker/emoji-picker-custom',
      name: 'EmojiPickerCustom',
    },
    {
      title: 'Another language',
      file: 'emoji-picker/emoji-picker-german',
      name: 'EmojiPickerGerman',
    },
  ]);
  return {
    overview,
    guidelines: (
      <>
        <section className={SECTION}>
          <h2 id="purpose" className={HEADING}>
            Purpose
          </h2>
          <p className={TEXT}>
            A panel for choosing emoji: a search box, a tab per category, a grid of every emoji the
            device can draw, a preview with the focused emoji&apos;s name, and a skin tone. M3 has
            no emoji picker, so it is drawn with M3&apos;s surfaces, tabs, menus and type.
          </p>
          <ul className={LIST}>
            <li>
              <InlineCode>EmojiPickerTrigger</InlineCode>: an emoji button in a message field&apos;s
              tools, or beside any text box. It opens the picker, and inside a{' '}
              <InlineCode>MessageField</InlineCode> or <InlineCode>RichMessageField</InlineCode>{' '}
              each pick goes in at the caret through the field&apos;s{' '}
              <InlineCode>insertText</InlineCode> (<InlineCode>insert=&#123;false&#125;</InlineCode>{' '}
              turns it off).
            </li>
            <li>
              <InlineCode>EmojiPicker</InlineCode>: the panel alone, placed by the app (a side
              panel, a settings page, a status).
            </li>
            <li>
              The category tabs are M3&apos;s secondary tabs by default;{' '}
              <InlineCode>tabsVariant=&quot;primary&quot;</InlineCode> draws primary tabs, on the
              picker or the trigger.
            </li>
            <li>
              For a short, fixed row of reactions to a message, use a{' '}
              <InlineCode>ReactionPicker</InlineCode> instead.
            </li>
          </ul>
          <p className={TEXT}>
            Import it from <InlineCode>@windmorph/react-pro/emoji-picker</InlineCode>, with{' '}
            <InlineCode>emojibase-data</InlineCode> and <InlineCode>emojibase</InlineCode> installed
            (<InlineCode>pnpm add emojibase-data emojibase</InlineCode>): its default loader imports
            the data, so bundlers need the package even when you pass your own. Pro&apos;s main
            entry never reaches the data.
          </p>
        </section>
        <section className={SECTION}>
          <h2 id="where-it-shows" className={HEADING}>
            Where it shows
          </h2>
          <p className={TEXT}>
            The trigger&apos;s <InlineCode>presentation</InlineCode> picks the form, decided as it
            opens, so a rotation or a resize while it&apos;s open keeps the picker, its search and
            its focus:
          </p>
          <ul className={LIST}>
            <li>
              <InlineCode>popover</InlineCode>: inside a message field, against the whole field,
              above it (below where there&apos;s no room) and aligned to the side the button is on,
              so it never covers the text being written; elsewhere,{' '}
              <InlineCode>top-start</InlineCode> of the button. <InlineCode>placement</InlineCode>{' '}
              changes the side, <InlineCode>anchorRef</InlineCode> places it against an element of
              yours (a composer you lay out yourself), and its height follows the window. Beside a
              field it isn&apos;t modal: the field stays usable, a press in it keeps the picker
              open, and a press or focus elsewhere closes it.
            </li>
            <li>
              <InlineCode>sheet</InlineCode>: a modal bottom sheet with a drag handle, at most{' '}
              <InlineCode>--wm-emoji-picker-sheet-height</InlineCode>, with its search and tabs at
              the top and its footer at the bottom.
            </li>
            <li>
              <InlineCode>docked</InlineCode>: in the message field it&apos;s in, with nothing
              dimmed, so each pick shows in the text as it goes in.{' '}
              <InlineCode>dockedPlacement</InlineCode> says where:
              <ul className="mt-2 flex flex-col gap-2 ps-5 [&>li]:list-[circle]">
                <li>
                  <InlineCode>below</InlineCode>: in the keyboard&apos;s place, as messaging apps do
                  on phones. The on-screen keyboard closes and the panel takes its height, so the
                  field stays where it was. The emoji button becomes a keyboard button (&ldquo;Show
                  keyboard&rdquo;) that puts the caret back in the text, and a press in the text
                  goes back to typing too.
                </li>
                <li>
                  <InlineCode>above</InlineCode>: above the field, taking the room of the
                  conversation above it, so the field stays where it was. The button keeps its emoji
                  icon and is named &ldquo;Hide emoji&rdquo; (<InlineCode>labels.hide</InlineCode>).
                  Lay the conversation out to give the room up: in a flex column, the scrolling list
                  above the field as <InlineCode>flex: 1</InlineCode> with{' '}
                  <InlineCode>min-height: 0</InlineCode>, pinned to its end so the last messages
                  stay in sight.
                </li>
                <li>
                  <InlineCode>auto</InlineCode> (the default): above from the medium window size,
                  where there&apos;s no on-screen keyboard to replace, below it under that.
                </li>
              </ul>
            </li>
            <li>
              <InlineCode>auto</InlineCode> (the default): the popover from the medium window size
              or with a fine pointer; below it by touch, docked inside a message field and a sheet
              anywhere else. <InlineCode>docked</InlineCode> outside a message field falls back to
              the sheet.
            </li>
          </ul>
          <p className={TEXT}>
            A pick keeps the picker open for more; Escape or a press outside closes it, and{' '}
            <InlineCode>closeOnSelect</InlineCode> closes it on the first pick. Inside a message
            field, <InlineCode>focusOnSelect</InlineCode> says where focus goes after a pick:{' '}
            <InlineCode>auto</InlineCode> (the default) puts a mouse or pen pick back in the text,
            the caret after the emoji, so the next keys typed carry on the message, keeps a keyboard
            pick on the emoji picked, and leaves a touch where it was, so the on-screen keyboard
            stays down; <InlineCode>picker</InlineCode> always stays in the picker and{' '}
            <InlineCode>field</InlineCode> always goes back to the text. In the sheet focus stays in
            the sheet. The trigger&apos;s button renders on the server; the panel&apos;s code and
            the data load on the button&apos;s first hover, focus or press, so a closed trigger
            costs little.
          </p>
          <p className={TEXT}>
            Open, in a popover or docked, the panel counts among the page&apos;s open popups, for
            something of your own that floats over the page and keeps clear of them (
            <InlineCode>useOpenPopupBoxes</InlineCode>, from{' '}
            <InlineCode>@windmorph/react/primitives</InlineCode>).
          </p>
        </section>
        <section className={SECTION}>
          <h2 id="docked-motion" className={HEADING}>
            Docked: height and motion
          </h2>
          <ul className={LIST}>
            <li>
              Below the field, the panel never moves the field. With the on-screen keyboard up, it
              takes the keyboard&apos;s place at the keyboard&apos;s height, read as it swaps in,
              with no slide. With no keyboard up, it rises from the field&apos;s edge on the default
              spatial spring&apos;s duration with the effects easing, which never overshoots, so the
              height never bounces; closing is the reverse. Going back to typing, it holds its
              height until the keyboard has settled over it, and if no keyboard comes it slides down
              as on any other close. A motion interrupted part-way (the button pressed again
              mid-rise) turns back smoothly from where it is.
            </li>
            <li>
              The keyboard&apos;s height is remembered for the page&apos;s session, never stored.
              Before any keyboard has been measured the panel is 40% of the window, at most{' '}
              <InlineCode>20rem</InlineCode>; <InlineCode>defaultKeyboardHeight</InlineCode> gives
              it a height in px instead (one the app kept), and{' '}
              <InlineCode>onKeyboardHeightChange(height)</InlineCode> is called each time a new one
              is measured, so the app can keep it for the next visit. A{' '}
              <InlineCode>--wm-emoji-picker-docked-height</InlineCode> you set wins over both.
            </li>
            <li>
              Below the field on a phone, the panel takes the keyboard&apos;s place on the screen:
              it reaches the window&apos;s sides and foot whatever the field&apos;s own inset
              (stopping at a container that clips or scrolls), with the field&apos;s container
              colour, its grown corner on top and its outline, 8px under the field, and its search
              box a tone off it. With a mouse on a computer, a panel docked below keeps the
              field&apos;s width.
            </li>
            <li>
              Above the field (from the medium window size), the panel is part of the field: the
              field&apos;s container colour, grown corner and outline, 8px above it, its search box
              a tone off the panel. It opens and closes as the field&apos;s own rows do, its height
              on the field&apos;s spring with a fade, and the field stays exactly where it was. On a
              field with another container colour, set{' '}
              <InlineCode>--wm-emoji-picker-docked-above-search-container-color</InlineCode> a step
              from it.
            </li>
            <li>
              The <InlineCode>docked-*</InlineCode> tokens time the panel below the field (
              <InlineCode>docked-duration</InlineCode>, <InlineCode>docked-easing</InlineCode>,{' '}
              <InlineCode>docked-fade-duration</InlineCode>,{' '}
              <InlineCode>docked-fade-easing</InlineCode>); the{' '}
              <InlineCode>docked-below-*</InlineCode> tokens draw it (
              <InlineCode>docked-below-container-color</InlineCode>,{' '}
              <InlineCode>docked-below-container-shape</InlineCode>,{' '}
              <InlineCode>docked-below-search-container-color</InlineCode>,{' '}
              <InlineCode>docked-below-outline-color</InlineCode>,{' '}
              <InlineCode>docked-below-gap</InlineCode>) and the{' '}
              <InlineCode>docked-above-*</InlineCode> tokens the panel above it (
              <InlineCode>docked-above-container-color</InlineCode>,{' '}
              <InlineCode>docked-above-container-shape</InlineCode>,{' '}
              <InlineCode>docked-above-search-container-color</InlineCode>,{' '}
              <InlineCode>docked-above-outline-color</InlineCode>,{' '}
              <InlineCode>docked-above-gap</InlineCode>). Your own{' '}
              <InlineCode>container-color</InlineCode> and{' '}
              <InlineCode>search-container-color</InlineCode> win over the field&apos;s colours, and
              the <InlineCode>docked-below-*</InlineCode> and{' '}
              <InlineCode>docked-above-*</InlineCode> ones over both.
            </li>
            <li>
              Under reduced motion the height changes at once in both places and only the fades run.
            </li>
          </ul>
        </section>
        <section className={SECTION}>
          <h2 id="suggestions" className={HEADING}>
            Suggestions while typing
          </h2>
          <p className={TEXT}>
            <InlineCode>createEmojiSuggestions(options)</InlineCode> builds the source a{' '}
            <InlineCode>MessageField</InlineCode> or <InlineCode>RichMessageField</InlineCode> takes
            as <InlineCode>emojiSuggestions</InlineCode>: <InlineCode>:</InlineCode> and two letters
            (<InlineCode>:sm</InlineCode>) list matching emoji, and Enter, Tab or a press puts one
            in place of what was typed. The fields hold the trigger rules, keys and list (see
            Message field&apos;s Suggestions while typing); this entry holds the data, so a field
            without it never loads any. Build it once, at module level or in a{' '}
            <InlineCode>useMemo</InlineCode>, not on every render.
          </p>
          <ul className={LIST}>
            <li>
              <InlineCode>loadData</InlineCode> and <InlineCode>locale</InlineCode> load the data as
              the picker&apos;s do, on the first <InlineCode>:</InlineCode> typed, from your own
              bundle. A load that fails is given back for a few seconds, then the next{' '}
              <InlineCode>:</InlineCode> tries again.
            </li>
            <li>
              <InlineCode>loadShortcodes</InlineCode>: the shortcodes the list shows and matches (
              <InlineCode>:smile:</InlineCode>), by hexcode. Emojibase&apos;s own English ones by
              default with the default data (<InlineCode>defaultShortcodesLoader</InlineCode>), none
              with your own <InlineCode>loadData</InlineCode>; pass any of{' '}
              <InlineCode>emojibase-data</InlineCode>&apos;s presets, your own, or{' '}
              <InlineCode>null</InlineCode> for none (names and keywords still match).
            </li>
            <li>
              <InlineCode>custom</InlineCode> and <InlineCode>customText</InlineCode>: your own
              emoji, matched by id and name, as in the picker.
            </li>
            <li>
              <InlineCode>minChars</InlineCode> (2) characters after <InlineCode>:</InlineCode> open
              the list, and <InlineCode>maxItems</InlineCode> (10) caps it. With{' '}
              <InlineCode>replaceOnColon</InlineCode> (on), a <InlineCode>:</InlineCode> typed right
              after an exact shortcode (<InlineCode>:smile:</InlineCode>) turns it into the emoji.
            </li>
            <li>
              <InlineCode>emoticons</InlineCode> (off) turns an emoticon into its emoji (
              <InlineCode>:)</InlineCode> 🙂, <InlineCode>;)</InlineCode> 😉,{' '}
              <InlineCode>{'<3'}</InlineCode> ❤️, <InlineCode>^^</InlineCode> 😊) when a space
              follows it, and where it ends the text: as a new line starts, as the message is sent
              (so <InlineCode>onSubmit</InlineCode> gets the emoji, not what was typed) and as the
              field loses focus. It has to stand alone as a word (on a send or a blur, one that a
              word goes on from stays as typed), and never changes in code or a link. Undo gives
              back what was typed, in both fields, and it then stays as typed. An object adds your
              own to the built-in ones, <InlineCode>{"emoticons: { '^_^': '😊' }"}</InlineCode>, and
              wins over one with the same text.
            </li>
            <li>
              The list ranks an exact shortcode first, the recently used ones that match next
              (newest first), then shortcodes and names that start with what&apos;s typed, then a
              word of the name or a keyword. <InlineCode>storageKey</InlineCode> (
              <InlineCode>&quot;wm-emoji-picker&quot;</InlineCode>) is the picker&apos;s: pass the
              same one as your <InlineCode>EmojiPickerTrigger</InlineCode>, so the suggestions rank
              its Recently used first, take its skin tone and add their picks to it.
            </li>
            <li>
              <InlineCode>classNames</InlineCode> reaches the list&apos;s parts, and the list&apos;s
              tokens are the Message field page&apos;s suggestion list tokens; its words are the
              field&apos;s <InlineCode>emojiSuggestions</InlineCode>,{' '}
              <InlineCode>emojiLoading</InlineCode> and <InlineCode>emojiResults</InlineCode>{' '}
              <InlineCode>labels</InlineCode>.
            </li>
          </ul>
        </section>
        <section className={SECTION}>
          <h2 id="data-and-languages" className={HEADING}>
            Data and languages
          </h2>
          <ul className={LIST}>
            <li>
              The emoji, their names and their search words come from{' '}
              <InlineCode>emojibase-data</InlineCode>, loaded on first open from your own bundle,
              never from a third-party server, and kept for the page by{' '}
              <InlineCode>locale</InlineCode>. The default is English. The names and keywords are
              Unicode CLDR&apos;s, under the{' '}
              <a className="text-primary underline" href="https://www.unicode.org/license.txt">
                Unicode License v3
              </a>
              : credit them where your app lists its licences.
            </li>
            <li>
              For another language, pass that language&apos;s data and a{' '}
              <InlineCode>locale</InlineCode> to keep it under:{' '}
              <InlineCode>
                locale=&quot;de&quot; loadData=&#123;() =&gt;
                import(&apos;emojibase-data/de/data.json&apos;)&#125;
              </InlineCode>
              . Search then matches that language&apos;s names and keywords. Translate the
              picker&apos;s own words with <InlineCode>labels</InlineCode>, or once for the app with
              a <InlineCode>LabelsProvider</InlineCode> under its{' '}
              <InlineCode>EmojiPicker</InlineCode> key.
            </li>
            <li>
              Every word of a search must appear in an emoji&apos;s name or a keyword, anywhere in
              it (so languages written without spaces search too), ignoring case and accents.
            </li>
            <li>
              Emoji the device&apos;s font can&apos;t draw are hidden, found once per page by
              drawing a sample of each Unicode version; where flags draw as two letters, the country
              flags are hidden. Nothing about the device is stored.
            </li>
            <li>
              Glyphs are the platform&apos;s colour emoji font (
              <InlineCode>--wm-emoji-picker-font-family</InlineCode>).{' '}
              <InlineCode>renderEmoji</InlineCode> draws your own image set instead.
            </li>
          </ul>
        </section>
        <section className={SECTION}>
          <h2 id="custom-emoji" className={HEADING}>
            Custom and animated emoji
          </h2>
          <p className={TEXT}>
            <InlineCode>custom</InlineCode> adds your own emoji (
            <InlineCode>&#123; id, label, tags, src, animatedSrc, render &#125;</InlineCode>) in a
            Custom category after Recently used, found by search and kept in Recently used. A text
            box can&apos;t hold an image, so a pick hands text for it, <InlineCode>:id:</InlineCode>{' '}
            unless <InlineCode>customText</InlineCode> says otherwise, with the emoji itself in{' '}
            <InlineCode>custom</InlineCode>; draw its image wherever you show that text.{' '}
            <InlineCode>src</InlineCode> is drawn lazily; <InlineCode>animatedSrc</InlineCode> (GIF,
            WebP, APNG) plays only while the emoji is hovered or focused and in the preview, and
            never under reduced motion, so the grid stays still. An image that fails to load falls
            back: a failed <InlineCode>animatedSrc</InlineCode> to <InlineCode>src</InlineCode>, and
            a failed <InlineCode>src</InlineCode> to the label&apos;s first letter on a circle, the
            cell keeping its name.
          </p>
        </section>
        <section className={SECTION}>
          <h2 id="recently-used-and-skin-tone" className={HEADING}>
            Recently used and skin tone
          </h2>
          <ul className={LIST}>
            <li>
              Recently used holds the last <InlineCode>maxRecent</InlineCode> picks (16), newest
              first. A pick is recorded at once, but the row keeps its order until the picker opens
              again, so repeated presses never land on a moved emoji.
            </li>
            <li>
              One skin tone applies to the whole picker, chosen from the menu in its footer (opening
              from the button&apos;s end, so it stays over the picker); an emoji of two people takes
              its same-tone form.
            </li>
            <li>
              Both are kept in <InlineCode>localStorage</InlineCode> under{' '}
              <InlineCode>storageKey</InlineCode> (
              <InlineCode>&quot;wm-emoji-picker&quot;</InlineCode>; <InlineCode>null</InlineCode>{' '}
              keeps them in memory), and blocked or full storage never throws. Everyone using the
              browser shares the key, so an app with accounts passes one per account, or controls
              them with <InlineCode>recent</InlineCode> / <InlineCode>onRecentChange</InlineCode>{' '}
              and <InlineCode>skinTone</InlineCode> / <InlineCode>onSkinToneChange</InlineCode>.
            </li>
            <li>
              <InlineCode>useEmojiPickerStorage(storageKey)</InlineCode> reads and writes the same
              stored list and tone, for an app that shows recently used emoji elsewhere.{' '}
              <InlineCode>EMOJI_CATEGORIES</InlineCode> and{' '}
              <InlineCode>EMOJI_SKIN_TONES</InlineCode> list the categories and tones, for your own
              labels.
            </li>
          </ul>
        </section>
      </>
    ),
    api: (
      <section className={SECTION}>
        <h2 id="theming-and-tokens" className={HEADING}>
          Theming &amp; tokens
        </h2>
        <p className={TEXT}>
          Set the tokens below on the picker or any ancestor; the popover, the sheet and the docked
          panel read them too. <InlineCode>className</InlineCode> goes on the picker&apos;s root;
          style each part with <InlineCode>classNames</InlineCode>: <CodeList names={SLOTS} />. On
          the trigger, <InlineCode>className</InlineCode> goes on its button, and its{' '}
          <InlineCode>classNames</InlineCode> take <CodeList names={TRIGGER_SLOTS} /> (the
          picker&apos;s own keys). The root carries <InlineCode>data-loading</InlineCode>,{' '}
          <InlineCode>data-error</InlineCode>, <InlineCode>data-searching</InlineCode>,{' '}
          <InlineCode>data-skin-tone</InlineCode> and <InlineCode>data-tabs-variant</InlineCode>.
          Docked above a field, the picker sits in the field&apos;s{' '}
          <InlineCode>classNames.panelAbove</InlineCode> slot; below it, in{' '}
          <InlineCode>classNames.panel</InlineCode>.
        </p>
        <TokenTable set={emojiPickerTokenSet} caption="EmojiPicker tokens" />
      </section>
    ),
  };
}
