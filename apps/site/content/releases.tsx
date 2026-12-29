import type { ReactNode } from 'react';
import { InlineCode } from '../components/inline-code';
import { COMPONENT_META } from './components/catalog';

/** One group of changes in a release, such as "Components" or "Fixes". */
export interface ReleaseSection {
  title: string;
  items: ReactNode[];
}

/** A published version of `@windmorph/react`, as the "What's new" page lists it. */
export interface Release {
  /** The npm version, e.g. `0.2.0`. */
  version: string;
  /**
   * The publish date, `YYYY-MM-DD`. Left out until the version is published, so the page says
   * it's coming instead of showing a date that hasn't happened (`releases.test.ts` fails once
   * the core's `package.json` reaches an undated version).
   */
  date?: string;
  /** One or two sentences on what the release is about. */
  summary: ReactNode;
  sections: ReleaseSection[];
}

/** The core's component pages (Windmorph Pro and the Primitives reference aside). */
const CORE_PAGE_COUNT = COMPONENT_META.filter(
  (meta) => !meta.pro && meta.railGroup !== 'primitives',
).length;

/**
 * Every release, newest first. A new version adds an entry at the top; earlier entries are
 * never rewritten.
 */
export const RELEASES: Release[] = [
  {
    version: '0.2.40',
    date: '2026-12-29',
    summary: (
      <>
        The search bar can be denser, and the buttons in a dense search bar or field sit evenly at
        its ends.
      </>
    ),
    sections: [
      {
        title: 'Added',
        items: [
          <>
            <InlineCode>density</InlineCode> on <InlineCode>SearchBar</InlineCode>: the collapsed
            bar goes from 56px to 44px, and the open view&apos;s field stays 56px. Left out, the bar
            now follows your theme&apos;s density, as the other fields do;{' '}
            <InlineCode>{'density={0}'}</InlineCode> keeps it 56px. In a{' '}
            <InlineCode>SearchAppBar</InlineCode> it stays 56px unless you set its own.
          </>,
        ],
      },
      {
        title: 'Fixed',
        items: [
          <>
            In a dense <InlineCode>SearchField</InlineCode>, a button at either end is as far from
            the end as from the top, where the trailing one stayed 8px in.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.39',
    date: '2026-12-28',
    summary: (
      <>
        A button can look unavailable and still be found, the date and time pickers tell your form
        about refused text, and Windmorph Pro 0.2.49 brings a new video player you can build from
        its parts.
      </>
    ),
    sections: [
      {
        title: 'Added',
        items: [
          <>
            <InlineCode>softDisabled</InlineCode> on <InlineCode>Button</InlineCode> and{' '}
            <InlineCode>IconButton</InlineCode>, for an action people should still find while it
            isn&apos;t available: it looks disabled and does nothing, but keeps its focus, tooltip
            and description.
          </>,
          <>
            <InlineCode>onInvalidChange(invalid, reason)</InlineCode> on{' '}
            <InlineCode>TimeField</InlineCode>, <InlineCode>TimePicker</InlineCode>,{' '}
            <InlineCode>DatePicker</InlineCode> and <InlineCode>DateRangePicker</InlineCode>, as{' '}
            <InlineCode>DateField</InlineCode> has it, so your own Save button can wait for a typed
            date or time to be right.
          </>,
          <>
            <InlineCode>PickerDialogConfirmButton</InlineCode>, the OK of a{' '}
            <InlineCode>PickerDialog</InlineCode>. It reads what is typed first, then saves and
            closes; with text the picker refuses, the dialog stays open.
          </>,
          <>
            <InlineCode>--md-sys-focus-indicator-color</InlineCode>, the focus ring&apos;s colour on
            a coloured surface of your own.
          </>,
          <>
            For components of your own, in <InlineCode>@windmorph/react/primitives</InlineCode>:{' '}
            <InlineCode>useNestedOverlayState</InlineCode> for an overlay inside another;{' '}
            <InlineCode>useModalOpen</InlineCode>, <InlineCode>useOpenPopupBoxes</InlineCode> and{' '}
            <InlineCode>useOpenSurface</InlineCode> to know what is open over the page; and{' '}
            <InlineCode>PopupContainer</InlineCode>, which draws menus and tooltips into an element
            in the browser&apos;s top layer.
          </>,
        ],
      },
      {
        title: 'Changed',
        items: [
          <>
            <InlineCode>motion</InlineCode> 15 works too, beside 14.
          </>,
          <>
            A field emptied in <InlineCode>DatePicker</InlineCode> or{' '}
            <InlineCode>DateRangePicker</InlineCode> while the picker keeps its date shows the
            format error, and an hour or minute that isn&apos;t one, such as 25, stays in sight in{' '}
            <InlineCode>TimePicker</InlineCode>, marked invalid.
          </>,
        ],
      },
      {
        title: 'Fixed',
        items: [
          <>
            Back closes one dialog, sheet or menu at a time, the one opened last first, also after a
            soft navigation, on a page the browser kept, and in apps that answer or put off their
            own navigations.
          </>,
          <>
            A dialog inside another one stays usable when the outer one opens again, when both open
            together, or when React&apos;s <InlineCode>{'<Activity>'}</InlineCode> hides and shows
            the page.
          </>,
          <>
            The date pickers turn to the month of a date your app sets or the person types, mark the
            person&apos;s own today on a page the server drew, and keep a refused text beside the
            other field. A range over two years shows both.
          </>,
          <>
            A refused date or time is read again once your limits let it, and a field that leaves
            the page, or can&apos;t be edited any more, no longer holds a form back.
          </>,
          <>
            On a page that turns from left to right to right to left while it&apos;s open, the arrow
            keys, swipes and open dialogs turn with it.
          </>,
          <>
            Arrow keys pressed with Alt, Control or Command are left to the browser, and those
            without skip what a responsive class hides.
          </>,
          <>
            Enter, Escape and the arrow keys that pick a word in an input method stay its own, in
            Safari too.
          </>,
          <>
            A <InlineCode>Slider</InlineCode> whose <InlineCode>step</InlineCode> doesn&apos;t
            divide its range draws its stops where the thumb stops.
          </>,
          <>
            A tooltip stays shut after a swipe that begins on its button, and stays open through a
            click on a <InlineCode>pending</InlineCode> one. Tab and Escape in a persistent rich
            tooltip go where they should inside a dialog.
          </>,
          <>
            Escape closes a <InlineCode>Menu</InlineCode> while a submenu the pointer opened is
            beside it.
          </>,
          <>
            In forced colours the focus ring can be seen on selected parts, and a tab panel reached
            with Tab shows its ring.
          </>,
          <>
            <InlineCode>LoadingIndicator</InlineCode> and <InlineCode>Carousel</InlineCode> no
            longer warn of a hydration mismatch under reduced motion.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            Build your own video player: <InlineCode>VideoPlayerRoot</InlineCode>,{' '}
            <InlineCode>VideoPlayerFrame</InlineCode> and a part for each thing in it go where you
            put them. <InlineCode>VideoPlayer</InlineCode> is built from them (Pro 0.2.49).
          </>,
          <>
            <InlineCode>VideoPlayer</InlineCode> has a slot in every corner, an{' '}
            <InlineCode>overlay</InlineCode> for cards, and a <InlineCode>panel</InlineCode> that
            slides up with episodes or related videos, in full screen too (Pro 0.2.49).
          </>,
          <>
            Advertisements: <InlineCode>sourceKey</InlineCode> plays another video in the same
            player and keeps full screen, the sound and the speed.{' '}
            <InlineCode>VideoPlayerSkip</InlineCode> and{' '}
            <InlineCode>VideoPlayerCountdown</InlineCode> count down, and{' '}
            <InlineCode>{'seekable={false}'}</InlineCode> locks the scrubber (Pro 0.2.49).
          </>,
          <>
            The scrubber can show the picture of the moment pointed at (
            <InlineCode>scrubberPreview</InlineCode>), how much each moment is watched (
            <InlineCode>scrubberGraph</InlineCode>) and dots with labels (
            <InlineCode>scrubberMarks</InlineCode>). <InlineCode>MediaTimeSlider</InlineCode> takes
            them as <InlineCode>preview</InlineCode>, <InlineCode>graph</InlineCode> and{' '}
            <InlineCode>marks</InlineCode>, and <InlineCode>readOnly</InlineCode> and{' '}
            <InlineCode>thumbIcon</InlineCode> (Pro 0.2.49).
          </>,
          <>
            For short videos: a scrubber on the player&apos;s edge, a tap that plays and pauses,
            your own double tap, <InlineCode>{'fit="cover"'}</InlineCode> and{' '}
            <InlineCode>preload</InlineCode> for the next one (Pro 0.2.49).
          </>,
          <>
            With <InlineCode>mini</InlineCode>, a video goes on in a corner of the window as the
            page scrolls past it. The <InlineCode>cast</InlineCode> control opens the browser&apos;s
            picker of televisions, and <InlineCode>mediaInfo</InlineCode> names the video on a
            locked screen (Pro 0.2.49).
          </>,
          <>
            Holding the picture or Space plays at double speed, people choose the size and
            background of captions, a caption file that can&apos;t be loaded is said so, and{' '}
            <InlineCode>?</InlineCode> lists the keys that work (Pro 0.2.49).
          </>,
          <>
            Everything in <InlineCode>VideoPlayer</InlineCode> stands on one set of distances: 12px
            from its edges and 8px between groups. Its scrubber is larger and its icons are rounded;
            its tokens give the old sizes back. A page with a <InlineCode>VideoPlayer</InlineCode>{' '}
            loads about 40 kB more script, gzipped (Pro 0.2.49).
          </>,
          <>
            On a phone, a tap on a paused <InlineCode>VideoPlayer</InlineCode> puts its controls
            away so captions can be read, and the next one brings them back. A tap beside the
            settings only closes them (Pro 0.2.49).
          </>,
          <>
            <InlineCode>DataGrid</InlineCode> keeps the text of an edit that an error, a reload or a
            removed row cuts off. One value pasted over a range fills it, a column with options
            takes only those, and the grid is one tab stop with buttons in its cells too (Pro
            0.2.49).
          </>,
          <>
            <InlineCode>required</InlineCode> on <InlineCode>PhoneField</InlineCode> and{' '}
            <InlineCode>PinInput</InlineCode> stops a form with the field empty, as on an{' '}
            <InlineCode>{'<input>'}</InlineCode>. If your form was meant to be sent without it, take{' '}
            <InlineCode>required</InlineCode> off. <InlineCode>PhoneField</InlineCode> takes{' '}
            <InlineCode>labels.required</InlineCode> for the words (Pro 0.2.49).
          </>,
          <>
            <InlineCode>Calendar</InlineCode> drags an event from where it is held, keeps its times
            across a clock change, holds to blocked times by touch and keys too, and opens on the
            person&apos;s own today (Pro 0.2.49).
          </>,
          <>
            Text pasted into and copied out of <InlineCode>RichMessageField</InlineCode> keeps its
            lines, lists, tables, links and mentions (Pro 0.2.49).
          </>,
          <>
            <InlineCode>FeaturedCarousel</InlineCode> reaches every slide in a wide window, and
            keeps its slide and the focus as slides come and go (Pro 0.2.49).
          </>,
          <>
            <InlineCode>DataTable</InlineCode>&apos;s <InlineCode>renderCompactRow</InlineCode>{' '}
            takes <InlineCode>{"verticalAlign: 'top'"}</InlineCode>, so a row whose text wraps keeps
            its actions beside the first line (Pro 0.2.49).
          </>,
          <>
            Pro 0.2.49 needs <InlineCode>@windmorph/react</InlineCode> 0.2.39 or newer: update both
            together.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.38',
    date: '2026-12-25',
    summary: (
      <>
        Forms and typed dates keep what people entered, the focus ring shows on every coloured part,
        and Windmorph Pro 0.2.48 brings many fixes to its video player, tables and fields.
      </>
    ),
    sections: [
      {
        title: 'Fixed',
        items: [
          <>
            After a <InlineCode>{'<form action>'}</InlineCode> or a reset, a field shows and sends
            what the save left. <InlineCode>TextField</InlineCode>,{' '}
            <InlineCode>Checkbox</InlineCode>, <InlineCode>Switch</InlineCode>,{' '}
            <InlineCode>RadioGroup</InlineCode>, <InlineCode>Select</InlineCode>,{' '}
            <InlineCode>Autocomplete</InlineCode>, <InlineCode>Slider</InlineCode>,{' '}
            <InlineCode>DateField</InlineCode>, <InlineCode>TimeField</InlineCode> and a{' '}
            <InlineCode>List</InlineCode> item&apos;s control follow a{' '}
            <InlineCode>defaultValue</InlineCode> or <InlineCode>defaultChecked</InlineCode> that
            comes with the action or a moment later, where the value from before the edit came back
            and was sent again. A controlled one sends the value it shows, and{' '}
            <InlineCode>RangeSlider</InlineCode> resets both thumbs.
          </>,
          <>
            A typed or pasted date is never stored as another one. In{' '}
            <InlineCode>DateField</InlineCode>, <InlineCode>DatePicker</InlineCode> and{' '}
            <InlineCode>DateRangePicker</InlineCode>, a year-first date (&quot;2026-03-05&quot;,
            with or without a time) is read as that in every language, a date that doesn&apos;t fit
            the field&apos;s format stays as written with the error shown, and correcting the day,
            month or year leaves the other parts alone.
          </>,
          <>
            The date fields take the digits of every keyboard, show the Gregorian calendar in every
            locale in its own words and digits, and write dates the right way round in Arabic and
            Kyrgyz. <InlineCode>TimeField</InlineCode> reads the times it writes in Canadian French
            and Bulgarian.
          </>,
          <>
            <InlineCode>DateField</InlineCode> keeps a date outside <InlineCode>min</InlineCode> and{' '}
            <InlineCode>max</InlineCode> when someone only moves through the field. A range typed in{' '}
            <InlineCode>DateRangePicker</InlineCode> can&apos;t go past an unavailable day,{' '}
            <InlineCode>isDateUnavailable</InlineCode> is asked far less often, and Enter or Save
            stays on the dialog while a typed date is refused.
          </>,
          <>
            On a phone, two fingers on a calendar zoom the page. A swipe along the month&apos;s name
            only pages: it could open the year list or the button&apos;s tooltip, and lose the next
            tap. In a <InlineCode>DateRangePicker</InlineCode> with{' '}
            <InlineCode>monthLayout=&quot;paged&quot;</InlineCode>, a swipe after choosing the start
            leaves the range open for its end.
          </>,
          <>
            The focus ring shows on every coloured item and container, at 3:1 or more in every
            theme, mode and contrast level: a selected menu item, option, list item or chip, a
            vibrant toolbar, the clock dial. It takes the colour of the text there.
          </>,
          <>
            Keyboard focus no longer drops to the page when a <InlineCode>TopAppBar</InlineCode> or{' '}
            <InlineCode>SearchAppBar</InlineCode> scrolls away, or when a chip is removed in an{' '}
            <InlineCode>Autocomplete</InlineCode>, and a standard <InlineCode>SideSheet</InlineCode>{' '}
            gives it back to where it came from.
          </>,
          <>
            <InlineCode>Autocomplete</InlineCode> with{' '}
            <InlineCode>selectionMode=&quot;multiple&quot;</InlineCode> shows its chips as soon as{' '}
            <InlineCode>items</InlineCode> hold them, keeps what is typed when{' '}
            <InlineCode>value</InlineCode> is a new array on every render, and calls{' '}
            <InlineCode>onChange</InlineCode> only when the choices change. If you control{' '}
            <InlineCode>inputValue</InlineCode> too and empty it in{' '}
            <InlineCode>onChange</InlineCode>, empty it in <InlineCode>onBlur</InlineCode> as well.
            With more chosen than <InlineCode>maxSelections</InlineCode> allows, they can be removed
            one at a time, in <InlineCode>Select</InlineCode> too.
          </>,
          <>
            A dialog, sheet, menu or tooltip that opens again just as it finishes closing stays
            open; it could stay shut with <InlineCode>open</InlineCode> still true. A{' '}
            <InlineCode>ref</InlineCode> written in the JSX no longer makes a dialog, sheet or app
            bar start over at each render.
          </>,
          <>
            In <InlineCode>Tabs</InlineCode> with <InlineCode>swipeable</InlineCode>, a swipe on a{' '}
            <InlineCode>Slider</InlineCode>, or in a sheet opened from a panel, no longer changes
            the tab too. One that starts on a button, a card or a row now changes the tab instead of
            pressing it.
          </>,
          <>
            Your own height on an M, L or XL <InlineCode>Button</InlineCode> wins again (
            <InlineCode>h-12</InlineCode>), as before 0.2.34, and pressing a button in a{' '}
            <InlineCode>ButtonGroup</InlineCode> never wraps its neighbours&apos; labels.
          </>,
          <>
            A <InlineCode>List</InlineCode> row being reordered lands where the pointer let go, also
            after a quick move. A mouse let go outside a <InlineCode>Carousel</InlineCode>, a{' '}
            <InlineCode>BottomSheet</InlineCode> or a <InlineCode>PullToRefresh</InlineCode> area no
            longer goes on dragging as it comes back.
          </>,
          <>
            The app bars and the toolbar scroll hooks follow a <InlineCode>scrollRef</InlineCode>{' '}
            whose element mounts later or is replaced. A tooltip opened by a long press stays while
            a pointer or focus holds it, and a <InlineCode>vibrant</InlineCode>{' '}
            <InlineCode>Menu</InlineCode> in a bottom sheet can be read.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            A quote from <InlineCode>parseMarkers</InlineCode> has <InlineCode>blocks</InlineCode>{' '}
            (paragraphs, lists and code blocks) since Pro 0.2.41. Its <InlineCode>lines</InlineCode>
            , missing in Pro 0.2.41 to 0.2.47, are back beside them (Pro 0.2.48) and deprecated:
            read <InlineCode>blocks</InlineCode>. A code block or a list inside a quote, and a code
            block inside a list item, now show as blocks in <InlineCode>FormattedText</InlineCode>{' '}
            and <InlineCode>RichMessageField</InlineCode>, not as their markers.
          </>,
          <>
            Headings and dividers in message text (Pro 0.2.34): <InlineCode># </InlineCode> and{' '}
            <InlineCode>## </InlineCode> start a heading and <InlineCode>---</InlineCode> alone on
            its line is a divider. <InlineCode>RichMessageField</InlineCode> offers them once its
            toolbar&apos;s <InlineCode>groups</InlineCode> name <InlineCode>heading</InlineCode> and{' '}
            <InlineCode>divider</InlineCode>, and <InlineCode>headingLevel</InlineCode> on{' '}
            <InlineCode>FormattedText</InlineCode> puts them under your page&apos;s own headings.
            Text you stored earlier with such a line now shows a heading or a divider there. If you
            translate the field&apos;s words, add <InlineCode>heading</InlineCode> and{' '}
            <InlineCode>divider</InlineCode>.
          </>,
          <>
            <InlineCode>VideoPlayer</InlineCode> takes <InlineCode>skipMark</InlineCode> (Pro
            0.2.46). With <InlineCode>scrubber</InlineCode>, a skip by key grows the scrubber&apos;s
            handle into a pill holding the running total, <InlineCode>+5</InlineCode>,{' '}
            <InlineCode>+10</InlineCode>, and the total is said once, after the last press;{' '}
            <InlineCode>side</InlineCode>, the default, is as before. The scrubber&apos;s own arrow
            keys count in the total from Pro 0.2.47. <InlineCode>MediaTimeSlider</InlineCode> takes{' '}
            <InlineCode>thumbLabel</InlineCode> for a pill of your own. Quick skips add up even when
            a video is slow to catch up.
          </>,
          <>
            A <InlineCode>DataTable</InlineCode> drawn by the server has its column widths from the
            first paint, before its script runs, so its columns no longer jump, and a{' '}
            <InlineCode>plain</InlineCode> table gives its spare room to its{' '}
            <InlineCode>grow</InlineCode> column, or its last one, instead of to every column (Pro
            0.2.43). A <InlineCode>width: &apos;fit&apos;</InlineCode> column starts within a few px
            of its measured width (Pro 0.2.44), in a font with wide digits too (Pro 0.2.45).
          </>,
          <>
            With <InlineCode>emoticons</InlineCode> on in{' '}
            <InlineCode>createEmojiSuggestions</InlineCode>, one that ends the text becomes its
            emoji too: on a new line, on send (<InlineCode>onSubmit</InlineCode> gets the emoji) and
            as the field loses focus (Pro 0.2.42). Undo gives back what was typed, and it then
            stays. <InlineCode>^^</InlineCode> becomes 😊, and <InlineCode>emoticons</InlineCode>{' '}
            takes an object of your own, added to the built-in ones.
          </>,
          <>
            A video that plays while it&apos;s in view (
            <InlineCode>inView=&quot;play&quot;</InlineCode>) keeps the sound the person set each
            time it comes back, where it was muted again; <InlineCode>muted={'{false}'}</InlineCode>{' '}
            starts it with sound where the browser allows it, and muted with Turn sound on where it
            refuses. A press on the waiting mark reaches the picture (Pro 0.2.33).
          </>,
          <>
            Enter in <InlineCode>EmojiPicker</InlineCode>&apos;s search picks the first result, and
            no longer submits the form around it. In <InlineCode>RichMessageField</InlineCode>, a
            list, quote or code block that starts the text no longer makes the page scroll (Pro
            0.2.34).
          </>,
          <>
            A row of <InlineCode>MediaGrid</InlineCode> video tiles in a compact window no longer
            makes the page scroll sideways (Pro 0.2.30).
          </>,

          <>
            A <InlineCode>VideoPlayer</InlineCode> given another file (another quality, a renewed
            link) plays on from the same place, with its speed, sound and captions; in some browsers
            it stood still. A link renewed in <InlineCode>onError</InlineCode> plays on without
            another press, and <InlineCode>onTimeUpdate</InlineCode> isn&apos;t called with 0 while
            the file loads (Pro 0.2.48).
          </>,
          <>
            Play works after a video has failed, as Try again does. A paused video that failed, or a
            player left for another one, no longer starts by itself as the connection returns, and a
            player hidden by React&apos;s <InlineCode>&lt;Activity&gt;</InlineCode> pauses. One
            given <InlineCode>resumeFrom</InlineCode> stands there before it plays, and a place
            chosen before it has loaded wins. <InlineCode>onTimeUpdate</InlineCode> and{' '}
            <InlineCode>onFullScreenChange</InlineCode> are called only for a change, no longer as
            the player appears (Pro 0.2.48).
          </>,
          <>
            The video player&apos;s controls stay while the pointer rests on the bar or the
            scrubber, where they went from under it, and Play in the middle of the picture (
            <InlineCode>layout</InlineCode>) stays through a wait for data, focused and pressable. A
            held K, M or Shift+N acts once, and the Down arrow leaves a muted video muted (Pro
            0.2.48).
          </>,
          <>
            In a feed (<InlineCode>inView=&quot;play&quot;</InlineCode>), a video that starts itself
            muted shows Turn sound on, and one watched in picture-in-picture plays on when its
            player scrolls out of view. In <InlineCode>MediaViewer</InlineCode>, a video that ended
            starts over when you come back to it (Pro 0.2.48).
          </>,
          <>
            Autoplay and Rotate go to the settings when the player&apos;s{' '}
            <InlineCode>layout</InlineCode> has no place for them, and in development the player
            warns of a name it doesn&apos;t know. Captions run in their own language&apos;s
            direction, and those chosen by <InlineCode>defaultCaptionsLang</InlineCode> show when
            their files come late. <InlineCode>labels.back</InlineCode> and{' '}
            <InlineCode>labels.forward</InlineCode> get the number too, for a language&apos;s
            plural, and the default words say &quot;Forward 1 second&quot; (Pro 0.2.48).
          </>,
          <>
            Changed: the text in <InlineCode>MediaTimeSlider</InlineCode>&apos;s pill grows with the
            page&apos;s font size, where it was always 14px.{' '}
            <InlineCode>--wm-media-time-slider-pill-label-size</InlineCode> sets it (Pro 0.2.48).
          </>,
          <>
            Message text keeps more of what was written: a numbered list its first number, a list
            item its further lines, a link its formatting and an address with brackets, and code its
            backticks. Text with Windows line ends is read as well, and a long text full of unclosed
            markers no longer takes seconds to read (Pro 0.2.48).
          </>,
          <>
            In <InlineCode>RichMessageField</InlineCode>, Tab and Shift+Tab leave the field from
            inside a list, where Tab nested the item. Undo never brings back the text of another
            conversation, a text your app changes in <InlineCode>onChange</InlineCode> keeps the
            caret in place, a value set late no longer takes back what was typed, and a read-only
            field can&apos;t be formatted (Pro 0.2.48).
          </>,
          <>
            If a form of yours sends a <InlineCode>disabled</InlineCode>{' '}
            <InlineCode>PhoneField</InlineCode>, make it <InlineCode>readOnly</InlineCode>: a
            disabled one is no longer sent, as any disabled field (Pro 0.2.48).
          </>,
          <>
            Once a form action was done, <InlineCode>PhoneField</InlineCode> and{' '}
            <InlineCode>PinInput</InlineCode> went back to the first value they ever had. With{' '}
            <InlineCode>value</InlineCode> they now keep yours. Without it, they and{' '}
            <InlineCode>MessageField</InlineCode> go back to their{' '}
            <InlineCode>defaultValue</InlineCode> as their form is reset, the one the action brought
            included. A <InlineCode>PinInput</InlineCode> whose <InlineCode>onComplete</InlineCode>{' '}
            submits its form sends the code (Pro 0.2.48).
          </>,
          <>
            <InlineCode>PhoneField</InlineCode> and <InlineCode>PinInput</InlineCode> read the
            digits of any script. A phone number typed with no country chosen says that it
            isn&apos;t valid, where an empty value was sent, and digits typed in the middle of a
            number stay together (Pro 0.2.48).
          </>,
          <>
            A row deleted from a <InlineCode>DataTable</InlineCode> is no longer counted in the bulk
            bar or given to the next bulk action,{' '}
            <InlineCode>selectionMode=&quot;single&quot;</InlineCode> selects one row over all
            pages, and a date filter finds a row on the day its cell shows. In a form, the
            table&apos;s filters, search and checkboxes no longer submit it (Pro 0.2.48).
          </>,
          <>
            A <InlineCode>DataTable</InlineCode>&apos;s first paint puts pinned columns where they
            belong and keeps <InlineCode>minWidth</InlineCode> and <InlineCode>maxWidth</InlineCode>
            , a column of dates starts within a few px of its width in fonts whose digits differ (
            <InlineCode>--wm-data-table-digit-width</InlineCode> names your own font&apos;s), a fit
            column fits again when its format changes, and on a phone a long table no longer reads
            every row at each change (Pro 0.2.48).
          </>,
          <>
            In <InlineCode>DataGrid</InlineCode>, pressing another cell saves the edit and moves
            there; the next number typed used to go on in the first cell. An edit left as it was no
            longer calls <InlineCode>onCellChange</InlineCode>, and what{' '}
            <InlineCode>onPaste</InlineCode> corrects is saved. A selected range is cleared when
            other rows come under it: Delete and paste went to rows nobody had selected (Pro
            0.2.48).
          </>,
          <>
            Keyboard focus no longer falls to the page when what had it goes: in{' '}
            <InlineCode>DataTable</InlineCode>, <InlineCode>DataGrid</InlineCode>,{' '}
            <InlineCode>Calendar</InlineCode>, <InlineCode>TreeView</InlineCode>,{' '}
            <InlineCode>MediaUploadGrid</InlineCode> and the player&apos;s settings it moves to what
            is beside it or takes its place, and <InlineCode>ListDetailLayout</InlineCode> keeps it
            on the open pane as the layout widens to both (Pro 0.2.48).
          </>,
          <>
            A <InlineCode>Collapse</InlineCode> that folds with focus inside hands it back to the
            control that opened it, else to a <InlineCode>Collapse</InlineCode> that opens in its
            place or a control beside it, but to a text box only in that next step. Code of yours
            that moves focus as it folds still wins (Pro 0.2.48).
          </>,
          <>
            The focus ring shows on coloured parts too (a tonal <InlineCode>Alert</InlineCode>, a
            selected row, an event), in the colour of the text there, and over pictures in two
            tones. <InlineCode>Calendar</InlineCode> shows which day or slot has focus and scrolls
            it into view, and a <InlineCode>Popover</InlineCode> with{' '}
            <InlineCode>{'autoFocus={false}'}</InlineCode> shows that its panel has it (Pro 0.2.48).
          </>,
          <>
            The arrow keys move through the open menu of a <InlineCode>ReorderList</InlineCode>{' '}
            handle, where they moved the row. A list that turns <InlineCode>disabled</InlineCode>{' '}
            while you save keeps focus on its handle. Its handles are{' '}
            <InlineCode>aria-disabled</InlineCode> now, so a style of yours for{' '}
            <InlineCode>:disabled</InlineCode> no longer reaches them (Pro 0.2.48).
          </>,
          <>
            A <InlineCode>Popover</InlineCode> keeps the form it opened in, so turning a phone no
            longer empties its fields, and <InlineCode>ImageCropper</InlineCode> keeps the same part
            of the photo in the crop. A <InlineCode>TreeView</InlineCode> folder with nothing in it
            no longer shows Loading for ever, and <InlineCode>CopyField</InlineCode> says Copied
            even if your <InlineCode>onCopy</InlineCode> throws (Pro 0.2.48).
          </>,
          <>
            A part whose content draws nothing leaves no empty box, in{' '}
            <InlineCode>Alert</InlineCode>, <InlineCode>Avatar</InlineCode>,{' '}
            <InlineCode>Tag</InlineCode>, <InlineCode>ListDetailLayout</InlineCode> and others, and{' '}
            <InlineCode>FilePickerPointerType</InlineCode> is exported (Pro 0.2.48).
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.37',
    date: '2026-12-23',
    summary: (
      <>
        <InlineCode>Select</InlineCode> takes <InlineCode>autoFocus</InlineCode>, so a dialog whose
        only field is a select starts in it.
      </>
    ),
    sections: [
      {
        title: 'Fixed',
        items: [
          <>
            <InlineCode>Select</InlineCode> acts on <InlineCode>autoFocus</InlineCode>: its button
            takes focus on mount without opening the list, in every{' '}
            <InlineCode>presentation</InlineCode> and with <InlineCode>searchable</InlineCode>.
            Inside a <InlineCode>Dialog</InlineCode> it takes the dialog&apos;s first focus, as{' '}
            <InlineCode>TextField</InlineCode> does, instead of the Close button.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.36',
    date: '2026-12-20',
    summary: (
      <>
        A typed date gets its separators as it&apos;s typed, so a phone&apos;s number keypad can
        type a date in digits alone, and a swipe pages the month anywhere in the calendar.
      </>
    ),
    sections: [
      {
        title: 'Changed',
        items: [
          <>
            A typed date (<InlineCode>DateField</InlineCode>, and the typed mode of{' '}
            <InlineCode>DatePicker</InlineCode> and <InlineCode>DateRangePicker</InlineCode>) adds
            the locale&apos;s separators after the day and the month as they&apos;re typed:
            &quot;27111991&quot; is 27/11/1991. The rest of the format shows after the digits in the
            placeholder&apos;s colour (&quot;27/&quot; then &quot;MM/YYYY&quot;), hidden from screen
            readers. Backspace goes back over a separator, a typed separator still works, and the
            caret stays in place when a middle part is corrected.
          </>,
        ],
      },
      {
        title: 'Fixed',
        items: [
          <>
            A horizontal swipe changes the month over the month row, the weekday row and the six
            weeks, and in the full-screen picker a phone&apos;s <InlineCode>DateField</InlineCode>{' '}
            opens, anywhere below the header. A swipe that starts on a day counts too.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.35',
    date: '2026-12-19',
    summary: (
      <>
        A typed date can follow an order of its own, apart from the page&apos;s language, so someone
        who writes dates month first keeps a calendar in their own language.
      </>
    ),
    sections: [
      {
        title: 'Added',
        items: [
          <>
            <InlineCode>dateOrder</InlineCode> (<InlineCode>&quot;day-month-year&quot;</InlineCode>,{' '}
            <InlineCode>&quot;month-day-year&quot;</InlineCode> or{' '}
            <InlineCode>&quot;year-month-day&quot;</InlineCode>) sets the order a typed date is
            written and read in, on <InlineCode>DateField</InlineCode>,{' '}
            <InlineCode>DatePicker</InlineCode> and <InlineCode>DateRangePicker</InlineCode>, or for
            the whole app on <InlineCode>LocaleProvider</InlineCode>. The hint, the placeholder and
            the typed text follow it, with the locale&apos;s separators, while the calendar keeps
            naming its months and weekdays in the locale&apos;s language.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.34',
    date: '2026-12-19',
    summary: (
      <>
        Tooltip delays can be set once for a whole app, a date-of-birth field can be filled in by
        the browser, and buttons and the docked calendar read correctly with large text and near
        their limits.
      </>
    ),
    sections: [
      {
        title: 'Added',
        items: [
          <>
            <InlineCode>TooltipProvider</InlineCode> sets <InlineCode>openDelay</InlineCode> and{' '}
            <InlineCode>closeDelay</InlineCode> for every tooltip below it, the tooltips the
            components show themselves included, so moving across a row of icon buttons no longer
            flashes a tooltip on each. A trigger&apos;s own delays win, and without a provider
            nothing changes. A pointer leaving waits at least 100ms, so it can move onto the tooltip
            (WCAG 1.4.13), and a touch long press keeps its 1.5s.
          </>,
          <>
            <InlineCode>DateField</InlineCode> takes <InlineCode>autoComplete</InlineCode>, so a
            field for the person&apos;s own date of birth can say{' '}
            <InlineCode>&quot;bday&quot;</InlineCode> (WCAG 1.3.5). A date the browser fills in is
            read at once, through the same checks as a typed one, and{' '}
            <InlineCode>onChange</InlineCode> is called with it.
          </>,
        ],
      },
      {
        title: 'Fixes',
        items: [
          <>
            A <InlineCode>Button</InlineCode> label too long for its button wraps and the button
            grows taller, so the text stays inside its edges, such as a full-width button in a
            narrow column with the text at 200% (WCAG 1.4.4). A label that fits looks as before.
          </>,
          <>
            In <InlineCode>DateField</InlineCode>&apos;s docked calendar, a neighbouring
            month&apos;s day past <InlineCode>max</InlineCode>, before <InlineCode>min</InlineCode>{' '}
            or unavailable looks disabled, as the shown month&apos;s do.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.33',
    date: '2026-12-17',
    summary: (
      <>
        The focus ring on a snackbar&apos;s action and close button shows on the snackbar&apos;s
        dark ground, so someone on a keyboard can see that Undo has the focus.
      </>
    ),
    sections: [
      {
        title: 'Fixes',
        items: [
          <>
            The focus ring on a <InlineCode>Snackbar</InlineCode>&apos;s action and close button is{' '}
            <InlineCode>inverse-primary</InlineCode>, as the action&apos;s words are. It was{' '}
            <InlineCode>secondary</InlineCode>, a colour for the page, which on the snackbar&apos;s{' '}
            <InlineCode>inverse-surface</InlineCode> fell below the 3:1 that WCAG 2.2 (1.4.11) asks
            for: 2.04:1 in light mode and 1.32:1 in dark with Material&apos;s baseline colours.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.32',
    date: '2026-12-16',
    summary: (
      <>
        The calendar that opens under a date field on a computer follows the date picker&apos;s
        container colour token, as the dialog on a phone does. With Windmorph Pro, update both
        packages together (Pro 0.2.40 or later): its video player places its controls in a top bar,
        the middle of the picture or the foot&apos;s bar, with places for your own pill and logo.
      </>
    ),
    sections: [
      {
        title: 'Fixes',
        items: [
          <>
            The calendar that opens under a <InlineCode>DateField</InlineCode> on a computer takes{' '}
            <InlineCode>--md-comp-date-picker-modal-container-color</InlineCode>, as the dialog on a
            phone does. It painted its own surface colour, so the token changed nothing there. Its
            corners and shadow stay as they were.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            <InlineCode>VideoPlayer</InlineCode> places its controls:{' '}
            <InlineCode>layout</InlineCode> names, by the player&apos;s own width, which controls
            sit in a top bar, in the middle of the picture or in the foot&apos;s bar, and which
            share a container. A phone can have Autoplay, Captions and Settings at the top,
            Previous, Play and Next in the middle, and the time and Full screen at the foot; the
            same player, wider, has everything at the foot again. With nothing set it is as before.
          </>,
          <>
            A Previous button with <InlineCode>onPrevious</InlineCode> (Shift+P), and two slots:{' '}
            <InlineCode>topEnd</InlineCode> for a pill you show at a moment you choose, and{' '}
            <InlineCode>bottomEnd</InlineCode> for a channel&apos;s logo that moves with the
            controls.
          </>,
          <>
            The video player&apos;s resumed note and Turn sound on no longer stay over the{' '}
            <InlineCode>ended</InlineCode> slot, and <InlineCode>ListDetailLayout</InlineCode> no
            longer draws a focus ring round a whole column when the window is entered by keyboard.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.31',
    date: '2026-12-16',
    summary: (
      <>
        A time field holds no time once it refuses what is typed, as a date field does, and a reset
        from your app empties either field after a refusal. With Windmorph Pro, update both packages
        together (Pro 0.2.39 or later).
      </>
    ),
    sections: [
      {
        title: 'Fixes',
        items: [
          <>
            <InlineCode>TimeField</InlineCode> tells the app <InlineCode>null</InlineCode> for typed
            text it refuses (not a time, before <InlineCode>min</InlineCode>, after{' '}
            <InlineCode>max</InlineCode>) when it held a time, as <InlineCode>DateField</InlineCode>{' '}
            does. It kept the earlier time while showing the error, so a form sent a time the field
            showed as wrong. The text and its error stay for the person to correct.
          </>,
          <>
            A <InlineCode>DateField</InlineCode> or <InlineCode>TimeField</InlineCode> whose app
            keeps its value when the field refuses typed text empties again on a later reset to{' '}
            <InlineCode>null</InlineCode>. The typed text and its error used to stay, and{' '}
            <InlineCode>onInvalidChange</InlineCode> wasn&apos;t told the field was valid again.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            An <InlineCode>Alert</InlineCode> with actions keeps one resize observer for its
            one-line measure, where it started a new one on every render of its parent.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.30',
    date: '2026-12-14',
    summary: (
      <>
        A date field tells the app when its text is refused or valid again, an optional one
        included, and the format fills <InlineCode>{'{hint}'}</InlineCode> in your own error words.
        With Windmorph Pro, update both packages together (Pro 0.2.38 or later).
      </>
    ),
    sections: [
      {
        title: 'Added',
        items: [
          <>
            <InlineCode>DateField</InlineCode> takes{' '}
            <InlineCode>onInvalidChange(invalid, reason)</InlineCode>: <InlineCode>true</InlineCode>{' '}
            with <InlineCode>&apos;format&apos;</InlineCode>,{' '}
            <InlineCode>&apos;outOfRange&apos;</InlineCode> or{' '}
            <InlineCode>&apos;unavailable&apos;</InlineCode> when the typed text is refused, and{' '}
            <InlineCode>false</InlineCode> with <InlineCode>null</InlineCode> when it is valid
            again. <InlineCode>onChange(null)</InlineCode> can&apos;t tell a refused date from a
            cleared field and isn&apos;t called when the field held no date, so an optional date
            with <InlineCode>min</InlineCode> set could carry on while the field said &quot;Date out
            of range&quot;.
          </>,
        ],
      },
      {
        title: 'Fixes',
        items: [
          <>
            <InlineCode>{'{hint}'}</InlineCode> is replaced by the format in the words an app
            supplies, as in the defaults: <InlineCode>labels.invalidDate</InlineCode> of a{' '}
            <InlineCode>DateField</InlineCode> or <InlineCode>DatePicker</InlineCode> and{' '}
            <InlineCode>labels.invalidTime</InlineCode> of a <InlineCode>TimeField</InlineCode>. A
            translated label no longer shows the braces.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            An <InlineCode>Alert</InlineCode> with actions and a close button puts its icon,
            message, action and close button on one centre line beside a one-line message (from
            480px); they stay at the top when the message wraps, and when stacked.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.29',
    date: '2026-12-14',
    summary: (
      <>
        A date field that refuses a typed date tells the app, and the keyboard focus ring of a radio
        button or checkbox no longer covers the start of its label. With Windmorph Pro, update both
        packages together (Pro 0.2.37 or later).
      </>
    ),
    sections: [
      {
        title: 'Fixes',
        items: [
          <>
            A <InlineCode>DateField</InlineCode> that refuses a typed date (before{' '}
            <InlineCode>min</InlineCode>, after <InlineCode>max</InlineCode>, turned away by{' '}
            <InlineCode>isDateUnavailable</InlineCode>, or not a date) now calls{' '}
            <InlineCode>onChange(null)</InlineCode>, as a cleared field does, so an app or a form no
            longer keeps the earlier date while the screen shows another. The typed text and its
            error stay for the person to correct.
          </>,
          <>
            The focus ring of a <InlineCode>Radio</InlineCode> or <InlineCode>Checkbox</InlineCode>{' '}
            ends 5px past its control, and the label began at the control&apos;s edge, so the ring
            covered its first letter. The label now starts 8px from the control.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            The mark on the video player&apos;s Settings button (
            <InlineCode>settingsBadge</InlineCode>, such as HD or 4K) is painted over the gear
            instead of under it, and ends 4px past the icon, over the gear&apos;s top corner.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.28',
    date: '2026-12-12',
    summary: (
      <>
        Only one state layer is painted at a time, as Material 3 says, so text on a pressed button
        or a hovered menu item keeps its contrast. With Windmorph Pro, update both packages together
        (Pro 0.2.36 or later).
      </>
    ),
    sections: [
      {
        title: 'Fixes',
        items: [
          <>
            A pressed element no longer shows its hover layer under the ripple&apos;s pressed layer
            (about 17% in all, now the pressed 10%). An open, hovered submenu trigger or chip no
            longer adds its open layer to the hover layer (about 18%, now 10%). The stronger layer
            replaces the weaker one, so text on a pressed filled or tonal button, and a menu
            item&apos;s second line, stays above 4.5:1.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            Controls over a picture (the video player&apos;s buttons) take a pressed layer of 20%,
            above their 16% hover layer, so a press still shows.{' '}
            <InlineCode>--wm-on-media-pressed-opacity</InlineCode> sets it.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.27',
    date: '2026-12-12',
    summary: (
      <>
        <InlineCode>createTheme</InlineCode> and the CLI can build a theme with the earlier M3
        colour mapping that Google&apos;s published tokens use. In Windmorph Pro, an avatar&apos;s
        away dot is a crescent, so presence no longer rests on colour alone. With Windmorph Pro,
        update both packages together (Pro 0.2.35 or later).
      </>
    ),
    sections: [
      {
        title: 'Themes and tokens',
        items: [
          <>
            <InlineCode>spec: &apos;2021&apos;</InlineCode> on <InlineCode>createTheme</InlineCode>{' '}
            (<InlineCode>--spec 2021</InlineCode> in the CLI) builds a theme with the earlier tone
            mapping of Google&apos;s published baseline tokens: dark surfaces at tones 6, 10, 12, 17
            and 22, so a menu stands further off a card, and paler containers with darker text.
            <InlineCode>&apos;2025&apos;</InlineCode> stays the default, and the built-in themes are
            unchanged. The Theming page&apos;s Colour spec section compares the two.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            An <InlineCode>Avatar</InlineCode>&apos;s presence states differ by shape as well as
            colour: online is a filled dot, away a crescent and offline a hollow ring, so people who
            can&apos;t tell the colours apart can tell the states apart.
          </>,
          <>
            <InlineCode>presenceMarks</InlineCode> on <InlineCode>Avatar</InlineCode> puts your own
            mark in place of a state&apos;s shape, for example a clock for away.
          </>,
          <>
            <InlineCode>withChartColors</InlineCode> follows a theme&apos;s colour spec, so a 2021
            theme&apos;s chart colours match its own roles.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.26',
    date: '2026-12-10',
    summary: (
      <>
        <InlineCode>List</InlineCode> types <InlineCode>escapeKeyBehavior</InlineCode> and{' '}
        <InlineCode>Autocomplete</InlineCode> types its input&apos;s attributes. Windmorph Pro
        0.2.33 works with it unchanged.
      </>
    ),
    sections: [
      {
        title: 'Fixes',
        items: [
          <>
            <InlineCode>&lt;List escapeKeyBehavior=&quot;none&quot;&gt;</InlineCode> now compiles
            (it already worked when run). A list with <InlineCode>selectionMode</InlineCode> inside
            a <InlineCode>Dialog</InlineCode> can leave Escape to the dialog, instead of the first
            Escape unchecking every row.
          </>,
          <>
            <InlineCode>Autocomplete</InlineCode> types the attributes of its input, as{' '}
            <InlineCode>TextField</InlineCode> does: <InlineCode>maxLength</InlineCode>,{' '}
            <InlineCode>minLength</InlineCode>, <InlineCode>pattern</InlineCode>,{' '}
            <InlineCode>inputMode</InlineCode>, <InlineCode>autoCorrect</InlineCode> and{' '}
            <InlineCode>enterKeyHint</InlineCode>. They already reached the input; only the types
            were missing.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.25',
    date: '2026-12-09',
    summary: (
      <>
        Escape closes a multiple <InlineCode>Autocomplete</InlineCode> whose text and choices the
        app controls. Windmorph Pro 0.2.33 works with it unchanged.
      </>
    ),
    sections: [
      {
        title: 'Fixes',
        items: [
          <>
            An <InlineCode>Autocomplete</InlineCode> with{' '}
            <InlineCode>selectionMode=&quot;multiple&quot;</InlineCode> and both{' '}
            <InlineCode>inputValue</InlineCode> and <InlineCode>value</InlineCode> controlled closes
            its list on Escape, and on Enter with no option highlighted, instead of opening it again
            at once. The text and the chosen options stay as they are, and the chips and the clear
            button reach a screen reader again.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.24',
    date: '2026-12-09',
    summary: (
      <>
        A multiple <InlineCode>Autocomplete</InlineCode> that loads its options from a server keeps
        every chosen option&apos;s chip, with its picture, however the results change. Windmorph Pro
        0.2.33 works with it unchanged.
      </>
    ),
    sections: [
      {
        title: 'Fixes',
        items: [
          <>
            An <InlineCode>Autocomplete</InlineCode> with{' '}
            <InlineCode>selectionMode=&quot;multiple&quot;</InlineCode> and options from a server (
            <InlineCode>items</InlineCode>) no longer loses a chosen option&apos;s chip when the
            next search doesn&apos;t list it: the chip stays, with the text it last had, until it is
            removed, and Backspace in the empty field removes the last chosen option, listed or not.
          </>,
          <>
            A chip shows its option&apos;s <InlineCode>leadingIcon</InlineCode> (a person&apos;s
            picture) in the input chip&apos;s 24px avatar slot, and{' '}
            <InlineCode>classNames.chipAvatar</InlineCode> styles it.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.23',
    date: '2026-12-07',
    summary: (
      <>
        Back no longer stops at a page you already left when a dialog&apos;s action loads a new
        page. In Windmorph Pro, a feed video&apos;s picture can turn its sound on, avatars can keep
        their press to the picture, theater can follow the page&apos;s own room, and smaller fixes.
        With Windmorph Pro, update both packages together (Pro 0.2.32 or later).
      </>
    ),
    sections: [
      {
        title: 'Fixes',
        items: [
          <>
            A dialog with <InlineCode>closeOnBack</InlineCode> whose action replaces the page with a
            full page load no longer leaves the old page under the new one, where Back used to stop.
            Firefox and browsers without the Navigation API still keep it: turn{' '}
            <InlineCode>closeOnBack</InlineCode> off on a dialog whose action may leave that way.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            <InlineCode>pictureMutedPress=&quot;sound&quot;</InlineCode> on{' '}
            <InlineCode>VideoPlayer</InlineCode>: the first press on a video that started by itself
            without sound turns the sound on and keeps it playing.
          </>,
          <>
            <InlineCode>theaterFrom</InlineCode> takes a named container and its width, for a page
            that lays itself out by its own room. T no longer switches theater where the button is
            hidden.
          </>,
          <>
            <InlineCode>touchTarget={'{false}'}</InlineCode> on <InlineCode>Avatar</InlineCode>{' '}
            keeps a linked avatar&apos;s press to its picture, so a small picture in a dense list no
            longer takes presses from the controls next to it.
          </>,
          <>
            A <InlineCode>VideoPlayer</InlineCode> with <InlineCode>autoPlay</InlineCode> and{' '}
            <InlineCode>inView</InlineCode> keeps playing when React runs its effects again (Strict
            Mode, an <InlineCode>Activity</InlineCode> shown again).
          </>,
          <>
            On small <InlineCode>MediaUploadGrid</InlineCode> tiles the upload ring shrinks so it
            clears the remove button.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.22',
    date: '2026-12-07',
    summary: (
      <>
        A pane that scrolls by itself comes back where you left it, even after a press made before
        the page had finished loading. In Windmorph Pro, one progress indicator for an upload, a
        wavy option, and no stray focus ring after picking a file. With Windmorph Pro, update both
        packages together (Pro 0.2.31 or later).
      </>
    ),
    sections: [
      {
        title: 'Fixes',
        items: [
          <>
            <InlineCode>useScrollRestoration</InlineCode> keeps a page&apos;s position when it is
            left by a link pressed before the page hydrated, on a slow device or as soon as the link
            shows. A reloaded page scrolled or pressed before then stays where the person put it.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            An uploading <InlineCode>MediaUploadGrid</InlineCode> tile with no progress yet shows an
            indeterminate progress ring that eases into the value when it arrives, instead of a
            loading indicator that turns into a progress indicator.
          </>,
          <>
            <InlineCode>wavy</InlineCode> on <InlineCode>MediaUploadGrid</InlineCode> and{' '}
            <InlineCode>ImageCropDialog</InlineCode> draws an upload&apos;s progress with the wavy
            indicator.
          </>,
          <>
            After a file is picked through <InlineCode>FileTrigger</InlineCode>,{' '}
            <InlineCode>useFileTrigger</InlineCode> or the add tile, the next control focused after
            a touch or mouse press no longer shows a focus ring.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.21',
    date: '2026-12-06',
    summary: (
      <>
        A menu item can hold an on/off setting, <InlineCode>CheckboxIndicator</InlineCode> draws a
        checkbox for a row that is itself the checkbox, and Back after a page changes its address no
        longer leaves an extra step. With Windmorph Pro, update both packages together (Pro 0.2.29
        or later).
      </>
    ),
    sections: [
      {
        title: 'New',
        items: [
          <>
            <InlineCode>{'MenuItem control="checkbox"'}</InlineCode>, with{' '}
            <InlineCode>checked</InlineCode>, <InlineCode>defaultChecked</InlineCode> and{' '}
            <InlineCode>onCheckedChange</InlineCode>: one setting beside a menu&apos;s actions, with
            its check, that keeps the menu open and stays out of the menu&apos;s selection.
          </>,
          <>
            <InlineCode>CheckboxIndicator</InlineCode>: the checkbox&apos;s box alone, hidden from
            screen readers, for a card or row that is itself the checkbox.
          </>,
          <>
            <InlineCode>{'SideSheet closeButton={false}'}</InlineCode> leaves out the header&apos;s
            close while a header of your own shows one, such as a selection-mode bar.
          </>,
        ],
      },
      {
        title: 'Fixes',
        items: [
          <>
            A page that replaces or pushes its address from a dialog or sheet, or after one closes
            (a router&apos;s <InlineCode>replace</InlineCode>,{' '}
            <InlineCode>history.replaceState</InlineCode>, a close that takes its own query off the
            address), no longer leaves a stale history entry: Back leaves the page as it would with
            no dialog, and a second dialog over the first closes alone on Back, keeping what was
            typed in the first.
          </>,
          <>
            A dialog or sheet opened from the keyboard no longer shows its first icon button&apos;s
            tooltip, so the first Escape closes it. When the focused control inside one goes away,
            focus moves to its first control instead of the page.
          </>,
          <>
            In Safari, arrow keys in a right-to-left region of a left-to-right page go the right way
            in tabs, menus, lists, toolbars, sliders and the date and time fields.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            <InlineCode>MediaUploadGrid</InlineCode> reorders by drag: the other tiles slide aside
            as you move, the keyboard moves tiles with an Alt-key hint, worded by{' '}
            <InlineCode>labels.dragHint</InlineCode> and <InlineCode>labels.altKey</InlineCode>, and{' '}
            <InlineCode>retryable</InlineCode> shows Retry on a failed tile.
          </>,
          <>
            <InlineCode>MediaViewer</InlineCode> shows videos beside photos, with the video player
            loaded on demand, <InlineCode>playerProps</InlineCode>,{' '}
            <InlineCode>autoPlay</InlineCode> and <InlineCode>playIcon</InlineCode>;{' '}
            <InlineCode>MediaGrid</InlineCode> draws video tiles, and{' '}
            <InlineCode>MediaUploadGrid</InlineCode>&apos;s <InlineCode>onAction</InlineCode> hands
            on the tile.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.20',
    date: '2026-12-06',
    summary: (
      <>
        Back closes what is open: a dialog, a sheet, a full-screen search or a menu closes on the
        browser&apos;s Back and Android&apos;s back gesture, and the page stays. With Windmorph Pro,
        update both packages together (Pro 0.2.28 or later).
      </>
    ),
    sections: [
      {
        title: 'Back',
        items: [
          <>
            Dialogs, bottom and side sheets, picker dialogs, the modal navigation rail and the
            full-screen search view add one history entry while open, so Back closes them instead of
            leaving the page. A dialog that asks before closing asks on Back too.
          </>,
          <>
            Menus, Select, Autocomplete, the docked date and time lists and the FAB menu close on
            Android&apos;s back gesture.
          </>,
          <>
            <InlineCode>{'closeOnBack={false}'}</InlineCode> on each leaves Back to the page. With{' '}
            <InlineCode>{'closedBy="none"'}</InlineCode> and <InlineCode>closeOnBack</InlineCode>,
            Back keeps the surface open and the page where it is.
          </>,
          <>
            <InlineCode>useCloseOnBack</InlineCode> and <InlineCode>closeOnBackEnabled</InlineCode>{' '}
            in the primitives do the same for surfaces of your own.
          </>,
        ],
      },
      {
        title: 'Fixes',
        items: [
          <>
            A touch target at the edge of a dialog&apos;s content no longer scrolls the dialog
            sideways.
          </>,
          <>
            A snackbar is announced and its action can be pressed while a menu, popover or modal
            dialog is open, and the snackbar host sits above dialogs by default.
          </>,
          <>
            A menu that closes while its items change never makes the page scroll: it keeps what it
            showed and stays inside the window as it fades.
          </>,
          <>
            A dialog or sheet opened by its trigger calls its own{' '}
            <InlineCode>onOpenChange</InlineCode> when it opens and closes.
          </>,
        ],
      },
      {
        title: 'Before you update',
        items: [
          <>
            A dialog whose open state follows the address, such as a route shown as a modal, should
            take <InlineCode>{'closeOnBack={false}'}</InlineCode>.
          </>,
          <>
            A handler passed to both <InlineCode>DialogTrigger</InlineCode> and its{' '}
            <InlineCode>Dialog</InlineCode> now runs twice for each change.
          </>,
          <>
            Side padding given to <InlineCode>DialogContent</InlineCode> by an inline style or your
            own CSS now sets the text&apos;s inset directly: add 24px to keep the old one. Padding
            classes keep their meaning.
          </>,
          <>
            A snackbar host placed inside a frame of your own needs <InlineCode>isolate</InlineCode>{' '}
            on that frame to stay below the frame&apos;s neighbours.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            Back closes <InlineCode>ConfirmDialog</InlineCode> (through{' '}
            <InlineCode>onCancel</InlineCode>), <InlineCode>MediaViewer</InlineCode>,{' '}
            <InlineCode>ImageCropDialog</InlineCode> and <InlineCode>Popover</InlineCode>;
            Android&apos;s back gesture closes a non-modal popover,{' '}
            <InlineCode>ReactionPicker</InlineCode>&apos;s row, the video settings panel and the
            docked emoji panel. While an action is <InlineCode>pending</InlineCode>, Back does
            nothing.
          </>,
          <>
            <InlineCode>MediaUploadGrid</InlineCode> takes videos, a waiting state,{' '}
            <InlineCode>statusText</InlineCode> and <InlineCode>onAction</InlineCode> to open a
            tile.
          </>,
          <>
            A lifted <InlineCode>ReorderList</InlineCode> row is M3&apos;s dragged list item, on{' '}
            <InlineCode>surface</InlineCode>;{' '}
            <InlineCode>{'draggedColor="tertiary-container"'}</InlineCode> keeps the old fill.
          </>,
          <>
            <InlineCode>VideoPlayer</InlineCode>&apos;s keys work inside a dialog, and message
            fields hidden with their container keep their height.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.19',
    date: '2026-12-03',
    summary: (
      <>
        Links are your framework&apos;s own: in Next.js, <InlineCode>next/link</InlineCode> with
        everything it does. With Windmorph Pro, update both packages together (Pro 0.2.26 or later).
      </>
    ),
    sections: [
      {
        title: 'Links',
        items: [
          <>
            <InlineCode>render</InlineCode> takes your router&apos;s link, with all of its options,
            on every component that takes <InlineCode>href</InlineCode>:{' '}
            <InlineCode>{'<Button render={<Link href="/trips" replace />}>'}</InlineCode>.{' '}
            <InlineCode>Carousel</InlineCode> has <InlineCode>itemRender</InlineCode>.
          </>,
          <>
            In Next.js, <InlineCode>href</InlineCode> is drawn by <InlineCode>next/link</InlineCode>
            , so pages are fetched ahead and a page&apos;s loading state shows at once. A file (
            <InlineCode>download</InlineCode>) never is.
          </>,
          <>
            <InlineCode>LinkProvider</InlineCode> does the same for React Router, TanStack Router
            and others, and the primitives have <InlineCode>LinkElement</InlineCode> and{' '}
            <InlineCode>useLinkElement</InlineCode> for components of your own.
          </>,
          <>
            <InlineCode>useGuardedNavigate</InlineCode> takes <InlineCode>replace</InlineCode> and
            the router&apos;s own options.
          </>,
        ],
      },
      {
        title: 'Before you update',
        items: [
          <>Next.js 15.3 or later is needed.</>,
          <>
            An address that does something when it is asked for, such as signing out, must be a
            button: Next.js may now ask for it as soon as it is on the screen.
          </>,
          <>
            In the Pages Router, pass <InlineCode>{'link={Link}'}</InlineCode> to{' '}
            <InlineCode>NextRouterProvider</InlineCode>.
          </>,
          <>
            A <InlineCode>RouterProvider</InlineCode> of your own inside{' '}
            <InlineCode>NextRouterProvider</InlineCode>, to add a locale for example, stays, and
            your own link component goes in <InlineCode>link</InlineCode> too.
          </>,
          <>
            A test that expects a link to call a mocked <InlineCode>router.push</InlineCode> should
            look at the link&apos;s address instead.
          </>,
          <>
            In Windmorph Pro, a type that extends{' '}
            <InlineCode>NavigationRailGroupItemProps</InlineCode> is written with{' '}
            <InlineCode>&amp;</InlineCode>, and a chart&apos;s plot is made lower with{' '}
            <InlineCode>minHeight</InlineCode>, no longer with a smaller{' '}
            <InlineCode>min-h-*</InlineCode> in <InlineCode>classNames.body</InlineCode>.
          </>,
          <>
            To turn prefetching off, pass a <InlineCode>link</InlineCode> that sets{' '}
            <InlineCode>{'prefetch={false}'}</InlineCode>.
          </>,
        ],
      },
      {
        title: 'Fixes',
        items: [
          <>
            With React Aria 3.54, which new installs get, typing a letter in a{' '}
            <InlineCode>Menu</InlineCode> or <InlineCode>Select</InlineCode> goes to the next item
            that starts with it again.
          </>,
          <>
            A <InlineCode>FabMenuItem</InlineCode> in a menu (
            <InlineCode>presentation=&quot;menu&quot;</InlineCode>) keeps its link&apos;s{' '}
            <InlineCode>target</InlineCode>, <InlineCode>rel</InlineCode> and{' '}
            <InlineCode>download</InlineCode>.
          </>,
          <>
            A disabled link in a <InlineCode>List</InlineCode> is still a link for a screen reader.
          </>,
          <>
            Buttons keep the <InlineCode>tabIndex</InlineCode> they are given, so one that a
            list&apos;s arrow keys reach can stay out of the Tab order.
          </>,
          <>
            Space on a <InlineCode>MenuItem</InlineCode> link opens it once, not twice, and a link
            closes its menu also where several items can be chosen.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            <InlineCode>render</InlineCode> on <InlineCode>Link</InlineCode>,{' '}
            <InlineCode>Avatar</InlineCode>, <InlineCode>CommentRow</InlineCode>,{' '}
            <InlineCode>MessageFieldTrigger</InlineCode>, <InlineCode>SidePanelRailItem</InlineCode>{' '}
            and <InlineCode>NavigationRailGroup</InlineCode>, and{' '}
            <InlineCode>overflowRender</InlineCode> on <InlineCode>AvatarGroup</InlineCode>. Links
            people typed don&apos;t prefetch, unless you draw them with a router&apos;s link in{' '}
            <InlineCode>renderLink</InlineCode>.
          </>,
          <>
            <InlineCode>LineChart</InlineCode> takes <InlineCode>references</InlineCode>, values
            drawn across the plot with their names (a budget, a target), and a series can be{' '}
            <InlineCode>dotted</InlineCode>, for a projection.
          </>,
          <>
            <InlineCode>ListDetailLayout</InlineCode> no longer makes the page scroll sideways while
            its panes slide, or shows another page over the list on the way back.
          </>,
          <>
            A chart legend&apos;s colour keys can be seen on selected chips at medium and high
            contrast, and a chart in a wrapper with no height of its own draws all of its gridlines.
          </>,
          <>
            <InlineCode>ReactionPicker</InlineCode> takes <InlineCode>tabIndex</InlineCode>;{' '}
            <InlineCode>VideoPlayer</InlineCode>&apos;s big Play and the menu on a touch
            screen&apos;s <InlineCode>Calendar</InlineCode> events are no longer Tab stops of their
            own, and a disabled <InlineCode>NavigationRailGroupItem</InlineCode> has no address.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.18',
    date: '2026-12-01',
    summary: (
      <>
        Lists whose items a person puts in order, by dragging a handle or from its menu. In
        Windmorph Pro, a message field&apos;s formatting row that holds still when pressed.
      </>
    ),
    sections: [
      {
        title: 'Components',
        items: [
          <>
            <InlineCode>List</InlineCode> takes <InlineCode>onReorder</InlineCode>: each item gets a
            handle that drags it with a mouse, a finger or a pen (the item follows, the others slide
            aside) and, pressed, opens Move up, Move down, Move to top and Move to bottom, the way
            with the keyboard. The dragged item takes M3&apos;s dragged look, every move is said,
            and <InlineCode>useListItemReorder</InlineCode> gives an item&apos;s own menu the same
            moves.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            The formatting row of <InlineCode>MessageField</InlineCode> and{' '}
            <InlineCode>RichMessageField</InlineCode> scrolls sideways only: pressing one of its
            buttons sometimes moved every icon up by 4px.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.17',
    date: '2026-11-30',
    summary: (
      <>
        A fix for anything that fades out and is asked back mid-fade. In Windmorph Pro, the emoji
        panel docked below a field in the keyboard&apos;s place, a video bar that folds into
        Settings when it&apos;s narrow, and shelves that page cleanly in Safari.
      </>
    ),
    sections: [
      {
        title: 'Fixes',
        items: [
          <>
            <InlineCode>usePresence</InlineCode> keeps an element that opens again while its exit is
            still finishing. A media bar&apos;s time bubble, hovered again just after it began to
            fade, never came back.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            The emoji panel docked below a field takes the keyboard&apos;s place: the full width,
            down to the window&apos;s foot, in the field&apos;s colours.
          </>,
          <>
            <InlineCode>VideoPlayer</InlineCode>&apos;s bar folds what doesn&apos;t fit into
            Settings, least important first, so every control stays reachable down to 160px.
          </>,
          <>
            An emoji query after <InlineCode>:</InlineCode> takes letters and marks of any script.
          </>,
          <>
            <InlineCode>Shelf</InlineCode>&apos;s Previous and Next land on a card&apos;s start in
            Safari too, where the row had stopped mid-card.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.16',
    date: '2026-11-28',
    summary: (
      <>
        Option lists that can open above their field, and the on-screen keyboard read where it
        floats. In Windmorph Pro, people, tags and emoji suggested as you type.
      </>
    ),
    sections: [
      {
        title: 'Components',
        items: [
          <>
            <InlineCode>OptionPopover</InlineCode> takes a <InlineCode>placement</InlineCode>, so a
            field near the bottom of the window can open its list above itself, flipping below where
            there&apos;s no room.
          </>,
        ],
      },
      {
        title: 'Primitives',
        items: [
          <>
            <InlineCode>useKeyboardInset</InlineCode> reads a keyboard laid over the page through
            the VirtualKeyboard API, counting a floating keyboard from its top edge.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            <InlineCode>MessageField</InlineCode> and <InlineCode>RichMessageField</InlineCode>{' '}
            suggest people after <InlineCode>@</InlineCode>, tags after <InlineCode>#</InlineCode>{' '}
            and emoji after <InlineCode>:</InlineCode>, in a list above the field;{' '}
            <InlineCode>createEmojiSuggestions</InlineCode> builds the emoji source.
          </>,
          <>
            The docked emoji panel never moves the field: it takes the keyboard&apos;s place at its
            height, rises without a bounce, waits for the keyboard coming back and turns back
            smoothly when interrupted. Docked above a field on a computer, it takes the field&apos;s
            colour and corner.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.15',
    date: '2026-11-28',
    summary: (
      <>
        A select that reads one name everywhere, and app bar titles that stay in their column. In
        Windmorph Pro, a popover beside a field that the keyboard moves through in order.
      </>
    ),
    sections: [
      {
        title: 'Fixes',
        items: [
          <>
            A <InlineCode>Select</InlineCode> named by a heading above it (
            <InlineCode>aria-labelledby</InlineCode>) gives that name to its bottom sheet and its
            searchable list too, and a select with more than one name reads the same one on every
            part.
          </>,
          <>
            A long <InlineCode>TopAppBar</InlineCode> title or subtitle ends in an ellipsis within
            its column instead of running over the icons.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            Beside a message field, Tab and Shift + Tab move through the{' '}
            <InlineCode>EmojiPicker</InlineCode>&apos;s popover once, in the same order both ways,
            and on out of the page. Docked below the field with a mouse, the search box takes focus,
            so typing searches at once.
          </>,
          <>
            A custom emoji whose image fails shows its name&apos;s first letter, a compact{' '}
            <InlineCode>DataTable</InlineCode> list held to a height no longer adds scroll room
            around it, a video&apos;s first and last chapters grow to their ends under the pointer,
            and video settings rows read the words they show.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.14',
    date: '2026-11-27',
    summary: (
      <>
        Overlays that leave cleanly and search that folds more letters. In Windmorph Pro, an emoji
        picker that keeps out of the way of the text you&apos;re writing.
      </>
    ),
    sections: [
      {
        title: 'Fixes',
        items: [
          <>
            A closing menu, dialog, sheet or tooltip waits for the transitions still running inside
            it before it leaves, instead of staying in memory, and an open one no longer restyles
            its content on every render.
          </>,
          <>
            Search in <InlineCode>Select</InlineCode> and <InlineCode>Autocomplete</InlineCode>{' '}
            folds ø, ł, ß, æ, œ, þ, ð and the dotless ı, so &quot;strasse&quot; finds
            &quot;Straße&quot;.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            In a message field, <InlineCode>EmojiPicker</InlineCode>&apos;s popover opens against
            the field instead of over its text, and a pick with the mouse puts you back in the text
            (<InlineCode>focusOnSelect</InlineCode>). Docked on a computer, it opens above the field
            and leaves it in place (<InlineCode>dockedPlacement</InlineCode>).
          </>,
          <>
            The picker takes primary or secondary tabs (<InlineCode>tabsVariant</InlineCode>), its
            skin tone menu stays over the picker, a custom emoji that fails to load shows a
            fallback, and a message field&apos;s counter counts characters as people see them.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.13',
    date: '2026-11-26',
    summary: (
      <>
        A standard side sheet that stays inside the page when it shuts, and the on-screen
        keyboard&apos;s height for panels of your own.
      </>
    ),
    sections: [
      {
        title: 'Fixes',
        items: [
          <>
            A shut standard <InlineCode>SideSheet</InlineCode> no longer makes the page scroll
            sideways: content it positions inside itself, such as text only screen readers read, is
            clipped with it.
          </>,
        ],
      },
      {
        title: 'Primitives',
        items: [
          <>
            <InlineCode>useKeyboardInset</InlineCode> tells how far the on-screen keyboard covers
            the bottom of the window, for a panel that sits above the keyboard or takes its place.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.12',
    date: '2026-11-23',
    summary: (
      <>
        A full-screen dialog in your dialog colour. In Windmorph Pro, video settings that stay open
        while you use them, and rounded video players with clean corners.
      </>
    ),
    sections: [
      {
        title: 'Fixes',
        items: [
          <>
            A full-screen <InlineCode>Dialog</InlineCode> paints{' '}
            <InlineCode>--md-comp-dialog-container-color</InlineCode>, as the basic dialog does, so
            the same dialog keeps its colour on a phone and on a computer, while it opens too.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            <InlineCode>VideoPlayer</InlineCode> takes the app&apos;s speed presets and order of
            settings rows; <InlineCode>ListDetailLayout</InlineCode> takes a page heading for the
            detail shown alone; <InlineCode>StatTile</InlineCode> takes{' '}
            <InlineCode>valueText</InlineCode> and a chart series can be quiet.
          </>,
          <>
            A press anywhere inside the video settings keeps them open, the speed presets show the
            pointer, and a rounded player shows no dark rim at its corners over a bright picture. A
            rail group&apos;s divider runs its full height while the column scrolls.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.11',
    date: '2026-11-22',
    summary: (
      <>
        Menus that show their submenus in place, a list a person can put in order, and a
        media&apos;s length said the same way everywhere. In Windmorph Pro, a video player with its
        settings, a featured carousel, a shelf, a reorder list and a duration tag.
      </>
    ),
    sections: [
      {
        title: 'Components',
        items: [
          <>
            A <InlineCode>Menu</InlineCode> can show its submenus in place (
            <InlineCode>submenuPresentation=&quot;replace&quot;</InlineCode>), below a back button,
            its height springing to each page, and open inside an element of yours. A{' '}
            <InlineCode>MenuGroup</InlineCode> can be a group of choices beside the menu&apos;s
            actions, with a selection of its own.
          </>,
          <>
            <InlineCode>ListItemVideo</InlineCode>&apos;s <InlineCode>duration</InlineCode> takes
            seconds: a clock in the page&apos;s digits, read in words.
          </>,
        ],
      },
      {
        title: 'Primitives',
        items: [
          <>
            <InlineCode>useReorder</InlineCode>, the engine of a list a person puts in order: a drag
            from a row&apos;s handle, moves by action, a cancel, and scrolling near an edge.
          </>,
          <>
            <InlineCode>formatClock</InlineCode> and <InlineCode>formatDurationWords</InlineCode>{' '}
            say a media&apos;s length, and <InlineCode>usePageHeight</InlineCode> measures a page in
            a surface whose pages replace each other.
          </>,
        ],
      },
      {
        title: 'Fixes',
        items: [
          <>
            A <InlineCode>Dialog</InlineCode>, <InlineCode>BottomSheet</InlineCode> or{' '}
            <InlineCode>SideSheet</InlineCode> opened by Space on a switch or checkbox, or by a
            screen reader&apos;s click, takes its first focus.
          </>,
          <>
            <InlineCode>dark:</InlineCode> follows the nearest <InlineCode>ThemeScope</InlineCode>,
            so a light scope on a dark page is light.
          </>,
          <>
            <InlineCode>ThemeProvider</InlineCode> stores only the person&apos;s own choices: a mode
            the app sets for a while no longer replaces theirs.
          </>,
          <>
            Dates, times and numbers keep the page&apos;s locale and hour cycle inside a region laid
            out in the other direction; icon slots size an icon in a wrapper of its own; entrances
            print their final picture and show it at once under reduced motion.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            <InlineCode>VideoPlayer</InlineCode> and its settings,{' '}
            <InlineCode>FeaturedCarousel</InlineCode>, <InlineCode>Shelf</InlineCode>,{' '}
            <InlineCode>ReorderList</InlineCode> and <InlineCode>DurationTag</InlineCode>, with
            chapters on the time slider.
          </>,
          <>
            Fixes across the charts and <InlineCode>DataTable</InlineCode>, and a{' '}
            <InlineCode>PinInput</InlineCode> whose six boxes fit the narrowest dialog.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.10',
    date: '2026-11-18',
    summary: (
      <>
        Motion on numbers: a value or a list of values that springs on the theme&apos;s springs, a
        figure that counts to its new value, and entrances that play once, one item after another.
        In Windmorph Pro, a family of charts and a <InlineCode>DataTable</InlineCode> that scrolls
        under its header.
      </>
    ),
    sections: [
      {
        title: 'Motion on values',
        items: [
          <>
            <InlineCode>useM3SpringValue</InlineCode> and <InlineCode>useM3SpringValues</InlineCode>{' '}
            in <InlineCode>@windmorph/react/primitives</InlineCode> move a number, or a list of
            numbers, on the theme&apos;s springs, and keep their speed when a new target arrives
            mid-way. Matched by <InlineCode>keys</InlineCode>, the values a sliding window keeps
            carry on where they are, and <InlineCode>rest</InlineCode> says where a new one starts.
          </>,
          <>
            <InlineCode>AnimatedNumber</InlineCode> counts from one value to the next, in the
            value&apos;s own decimals; screen readers and copying get the value itself, never the
            figures passing.
          </>,
          <>
            <InlineCode>staggerDelays</InlineCode> and <InlineCode>useEntrance</InlineCode> play an
            entrance one item after another, once, when it first comes into view. Under reduced
            motion, values change at once.
          </>,
        ],
      },
      {
        title: 'Components',
        items: [
          <>
            <InlineCode>useNearestReveal</InlineCode> is public, for collections built on React
            Aria&apos;s hooks outside the core: arrow keys bring an item into view without first
            centring the whole collection, so the page moves only as far as the item needs.
          </>,
          <>
            <InlineCode>themeSelector</InlineCode> gives the selector of one theme, contrast level
            and mode in the theme CSS, for values of your own that follow the themes as the colour
            roles do.
          </>,
          <>
            Windmorph now needs <InlineCode>motion</InlineCode> 14.12 or later.
          </>,
        ],
      },
      {
        title: 'Fixes',
        items: [
          <>
            A polite announcement waiting for its live region (a focused button turning pending) no
            longer throws when its page goes away first.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            Charts, in <InlineCode>@windmorph/react-pro/charts</InlineCode>, on the theme&apos;s
            colours and springs in every theme, mode and contrast level:{' '}
            <InlineCode>StatTile</InlineCode> with a <InlineCode>Sparkline</InlineCode>,{' '}
            <InlineCode>Meter</InlineCode>, <InlineCode>LineChart</InlineCode>,{' '}
            <InlineCode>BarChart</InlineCode>, <InlineCode>SegmentedBar</InlineCode> and{' '}
            <InlineCode>SegmentedList</InlineCode> (plain parts, or ordered from lightest to
            darkest), <InlineCode>RankedBars</InlineCode> and <InlineCode>FunnelBars</InlineCode>.
            They are drawn in the server&apos;s HTML, read by pointer, finger and keyboard, and move
            from where they are when the numbers change.
          </>,
          <>
            <InlineCode>ChartFrame</InlineCode>, the card a chart sits in: its title names the
            chart, a switch shows the same numbers as a table, and it has empty, loading, pending
            and error states.
          </>,
          <>
            <InlineCode>DataTable</InlineCode> takes <InlineCode>maxHeight</InlineCode>: the rows
            scroll under the header. Columns cut off by a narrow window stay within the
            keyboard&apos;s reach, arrow keys no longer scroll the page to centre the table, and the
            compact list shows every figure with its column&apos;s name.
          </>,
          <>
            <InlineCode>RichMessageField</InlineCode>&apos;s mention list keeps its first suggestion
            when it opens under a pointer at rest, so Enter mentions the best match.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.9',
    date: '2026-11-16',
    summary: (
      <>
        One name for each idea across the library (the old names still work), links that show the
        router&apos;s address, overlays that show in full screen, and a modifier key pressed alone
        that no longer brings back a focus ring. In Windmorph Pro,{' '}
        <InlineCode>MediaTimeSlider</InlineCode>, a media player&apos;s position bar, and an{' '}
        <InlineCode>Avatar</InlineCode> of any size.
      </>
    ),
    sections: [
      {
        title: 'Components',
        items: [
          <>
            A <InlineCode>Carousel</InlineCode>&apos;s items can be links (
            <InlineCode>itemHref</InlineCode>, with <InlineCode>itemTarget</InlineCode> and{' '}
            <InlineCode>itemRel</InlineCode>), one tab stop each, that a modifier or the context
            menu opens in a new tab. Each item says its size (<InlineCode>data-size</InlineCode> and
            how open it is), so words over an item can fade as it shrinks, and{' '}
            <InlineCode>onFocalChange</InlineCode> names the item in the large place.
          </>,
          <>
            <InlineCode>controlPlacement=&quot;end&quot;</InlineCode> on{' '}
            <InlineCode>Switch</InlineCode>, <InlineCode>Checkbox</InlineCode>,{' '}
            <InlineCode>Radio</InlineCode> and <InlineCode>RadioGroup</InlineCode>: a settings row
            with its words at the start and its control at the end, the whole row being the label.
          </>,
          <>
            <InlineCode>valueText</InlineCode> on <InlineCode>Slider</InlineCode> and{' '}
            <InlineCode>RangeSlider</InlineCode> says the value in words for screen readers, such as
            a time; a screen reader&apos;s own change now calls <InlineCode>onChangeEnd</InlineCode>
            , as a key does.
          </>,
          <>
            <InlineCode>ThemeScope</InlineCode> takes <InlineCode>as=&quot;span&quot;</InlineCode>{' '}
            for content that takes only phrasing content, and{' '}
            <InlineCode>NextRouterProvider</InlineCode> takes the app&apos;s{' '}
            <InlineCode>basePath</InlineCode> and <InlineCode>trailingSlash</InlineCode>.
          </>,
          <>
            For sliders built on React Aria outside the library,{' '}
            <InlineCode>@windmorph/react/primitives</InlineCode> has the Slider&apos;s touch
            handling (<InlineCode>useSliderTouchTrack</InlineCode>) and its thumb helpers (
            <InlineCode>sliderThumbInputProps</InlineCode>,{' '}
            <InlineCode>sliderArrowRaises</InlineCode>).
          </>,
        ],
      },
      {
        title: 'One name for each idea',
        items: [
          <>
            Props that had two names now have the library&apos;s one:{' '}
            <InlineCode>heroAlign</InlineCode>, <InlineCode>verticalAlign</InlineCode> and{' '}
            <InlineCode>itemAlign</InlineCode>; <InlineCode>current</InlineCode> and{' '}
            <InlineCode>currentIcon</InlineCode> on navigation items, which mark the page the app is
            on; <InlineCode>onClose</InlineCode> on <InlineCode>Snackbar</InlineCode>; and{' '}
            <InlineCode>openDelay</InlineCode> on tooltip and submenu triggers. The old names still
            work, struck through in editors, and go in a later minor release.
          </>,
          <>
            A <InlineCode>Snackbar</InlineCode> given <InlineCode>onClose</InlineCode> now shows its
            close button: the name used to reach the page as an attribute and did nothing.
          </>,
        ],
      },
      {
        title: 'Fixes',
        items: [
          <>
            Links inside a <InlineCode>RouterProvider</InlineCode> with a{' '}
            <InlineCode>useHref</InlineCode> (an app&apos;s base path) show the router&apos;s
            address, so a new tab, a copied link or a crawler reaches the right page.
          </>,
          <>
            Tooltips, menus, sheets and dialogs show while an element is in full screen, and stay
            put as full screen starts or ends. Closing an overlay gives focus back without passing
            through the page, and icon buttons in an overlay show their own tooltips again.
          </>,
          <>
            A modifier key pressed alone (Option on a Mac, Caps Lock anywhere) no longer shows the
            focus ring of a control a pointer focused; a screen reader&apos;s rings, and an invalid
            field&apos;s after a form check, stay.
          </>,
          <>
            Touch targets that overlapped are apart: a <InlineCode>RadioGroup</InlineCode>&apos;s
            options and a multiple <InlineCode>Autocomplete</InlineCode>&apos;s chip rows are 48px
            apart, top to top, and a scrolling <InlineCode>ChipSet</InlineCode> shows a focused end
            chip&apos;s whole ring.
          </>,
          <>
            Escape in an <InlineCode>Autocomplete</InlineCode> list inside a bottom sheet closes
            only the list. In a <InlineCode>Carousel</InlineCode>, Enter after a mouse drag
            activates the item, a drag that starts on a picture scrolls, and focus that comes back
            after a press leaves the carousel where it was. A touch on a{' '}
            <InlineCode>Slider</InlineCode> reads the slider as it is now.
          </>,
          <>
            The recipes run on tailwind-variants 4 with the same classes as before, and the library
            needs React Aria 3.53.1 and React Stately 3.51.0 or later.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            <InlineCode>MediaTimeSlider</InlineCode>, a media player&apos;s position bar: a thin bar
            that grows under the pointer, the loaded ranges, a time bubble, the position in words,
            keys and a screen reader&apos;s step by <InlineCode>step</InlineCode> seconds, and a
            handle that holds where it was put until the seek lands. While it has focus, the time
            screen readers read stays still during playback.
          </>,
          <>
            <InlineCode>Avatar</InlineCode> and <InlineCode>AvatarGroup</InlineCode> take any size
            in px, or <InlineCode>--wm-avatar-size</InlineCode> from CSS, with a 48px touch target
            and a group&apos;s spacing that follow it; a rectangle <InlineCode>Skeleton</InlineCode>{' '}
            takes a <InlineCode>ratio</InlineCode>, standing for a picture before it loads.
          </>,
          <>
            Pro speaks the same names: <InlineCode>headingLevel</InlineCode>,{' '}
            <InlineCode>onFileAccept</InlineCode>, <InlineCode>loadingIndicator</InlineCode> and{' '}
            <InlineCode>endMessage</InlineCode>, <InlineCode>title</InlineCode> on{' '}
            <InlineCode>Popover</InlineCode> (now its header&apos;s text) and{' '}
            <InlineCode>NavigationRailGroup</InlineCode>, and <InlineCode>current</InlineCode> on a{' '}
            <InlineCode>SidePanelRailItem</InlineCode> link; the old names still work.
          </>,
          <>
            A <InlineCode>DataTable</InlineCode> row&apos;s link shows the router&apos;s address,
            and a focused link in collapsed <InlineCode>ExpandableText</InlineCode> keeps its whole
            ring.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.8',
    date: '2026-11-15',
    summary: (
      <>
        Two fixes to overlays inside overlays: a dialog or sheet placed inside one that a trigger
        opened keeps its own open state, and Escape in a dialog opened from a bottom sheet no longer
        closes the sheet behind it. In Windmorph Pro, <InlineCode>MediaGrid</InlineCode> picks the
        right file for its tiles and keeps the tile of a photo that can&apos;t be loaded.
      </>
    ),
    sections: [
      {
        title: 'Fixes',
        items: [
          <>
            A <InlineCode>Dialog</InlineCode> inside the content of a dialog that a{' '}
            <InlineCode>DialogTrigger</InlineCode> opened keeps its own open state. It took the
            trigger&apos;s, so it opened together with the outer dialog, each made the other inert,
            and nothing in either could take focus or be pressed. A form&apos;s own dialog (an
            &quot;Add a link&quot;, a &quot;Discard changes?&quot;) now stays closed until its{' '}
            <InlineCode>open</InlineCode> says so, and closes alone. A modal{' '}
            <InlineCode>BottomSheet</InlineCode> or <InlineCode>SideSheet</InlineCode> inside a
            sheet that a <InlineCode>SheetTrigger</InlineCode> opened does the same, and so does a{' '}
            <InlineCode>Menu</InlineCode> or <InlineCode>Select</InlineCode> shown as a sheet there.
          </>,
          <>
            Escape pressed in a dialog or sheet opened from inside a{' '}
            <InlineCode>BottomSheet</InlineCode> no longer closes the bottom sheet behind it. The
            sheet took the key from an overlay inside it that doesn&apos;t close on Escape (
            <InlineCode>closedBy=&quot;none&quot;</InlineCode>, a dialog while it saves). Escape
            that cancels a text being composed is left to the input method too.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            <InlineCode>MediaGrid</InlineCode> loads the smallest file that fills a tile when its
            photos are stored at several widths (<InlineCode>srcSet</InlineCode>). The tile&apos;s
            image had no <InlineCode>sizes</InlineCode>, so a browser took each tile to be as wide
            as the window and loaded the largest file. The grid now says how wide a tile shows from
            its own layout, and takes <InlineCode>sizes</InlineCode> for a grid narrower than the
            window.
          </>,
          <>
            A <InlineCode>MediaGrid</InlineCode> tile whose photo can&apos;t be loaded keeps its
            square, in a container colour with an icon (<InlineCode>fallbackIcon</InlineCode>),
            where the browser drew its broken-picture icon and the alt text. It is still a button
            named by the photo&apos;s <InlineCode>alt</InlineCode> and still calls{' '}
            <InlineCode>onAction</InlineCode>; a failure is noticed in the server&apos;s HTML too,
            and a photo with no address shows the placeholder at once.
          </>,
          <>
            A link <InlineCode>Avatar</InlineCode> takes <InlineCode>target</InlineCode>,{' '}
            <InlineCode>rel</InlineCode> and <InlineCode>download</InlineCode>, as an{' '}
            <InlineCode>&lt;a&gt;</InlineCode> does. With{' '}
            <InlineCode>target=&quot;_blank&quot;</InlineCode> its <InlineCode>rel</InlineCode>{' '}
            always holds <InlineCode>noopener noreferrer</InlineCode>, and its name says it opens in
            a new tab.
          </>,
          <>
            <InlineCode>ExpandableText</InlineCode> no longer shows &quot;See more&quot; on text
            that isn&apos;t cut. One line holding a standalone <InlineCode>Link</InlineCode> showed
            the button, and pressing it changed nothing: the link&apos;s 48px touch target was
            counted as text. The text itself is now measured.
          </>,
          <>
            A <InlineCode>stacked</InlineCode> <InlineCode>ReactionSummary</InlineCode> follows{' '}
            <InlineCode>size</InlineCode> as <InlineCode>ReactionPicker</InlineCode> does: its
            pressable button is the picker&apos;s height and padding (32px and 8px at{' '}
            <InlineCode>sm</InlineCode>) and its count takes the picker&apos;s label type, so a
            summary beside a picker neither stands taller nor moves the row as it appears.
          </>,
          <>
            A <InlineCode>Popover</InlineCode> inside the content of a popover that a{' '}
            <InlineCode>PopoverTrigger</InlineCode> opened keeps its own open state, as the
            core&apos;s dialogs and sheets now do. With this core, a{' '}
            <InlineCode>RichMessageField</InlineCode> works inside a dialog its trigger opened: its
            own link dialog used to open with it.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.7',
    date: '2026-11-14',
    summary: (
      <>
        Fixes from an audit of the chips, the overlays and the pickers: a date picker dialog saves
        the day Enter is pressed on, a dialog opened from a group or a bar is no longer part of it,
        and a chip with a remove button behaves as one chip. In Windmorph Pro,{' '}
        <InlineCode>Avatar</InlineCode> takes a status ring.
      </>
    ),
    sections: [
      {
        title: 'Fixes',
        items: [
          <>
            Enter on a day in a date picker dialog saves that day. The day was picked only when the
            key was let go, after the dialog had saved, so a <InlineCode>PickerDialog</InlineCode>{' '}
            around a <InlineCode>DatePicker</InlineCode> or a{' '}
            <InlineCode>DateRangePicker</InlineCode>, and a <InlineCode>DateField</InlineCode>
            &apos;s full-screen dialog, closed with the date picked before.
          </>,
          <>
            A dialog, menu or sheet opened from a <InlineCode>ButtonGroup</InlineCode>, a{' '}
            <InlineCode>ChipSet</InlineCode>, a toolbar, an app bar or a search bar is no longer
            part of it. Its buttons took the group&apos;s size, corners and{' '}
            <InlineCode>disabled</InlineCode>, its chips were selected and disabled with the set,
            its tooltips opened below as in the bar, and Tab inside it was pulled back to the
            group&apos;s selected button. One thing to check: an icon button in an overlay opened
            from a toolbar, an app bar or a search bar is filled again, as anywhere else on the
            page; pass <InlineCode>variant=&quot;standard&quot;</InlineCode> to keep it plain.
          </>,
          <>
            A chip with a remove button behaves as one chip. A press on the end of its label no
            longer removes it: the remove target stops where the label ends. What is about the whole
            chip (<InlineCode>data-*</InlineCode>, <InlineCode>hidden</InlineCode>,{' '}
            <InlineCode>inert</InlineCode>, dragging) goes on the chip, not on the button inside it;
            the focus indicator is drawn round the chip, so an{' '}
            <InlineCode>overflow-hidden</InlineCode> class can&apos;t cut it off; and a menu or
            tooltip trigger around the chip wires up its main button only, never Remove.
          </>,
          <>
            A <InlineCode>FilterChip</InlineCode> keeps its selection and keyboard focus when{' '}
            <InlineCode>onRemove</InlineCode> is added or taken away, as an app does to show the
            remove button only on wider windows.
          </>,
          <>
            A <InlineCode>ChipSet</InlineCode> with <InlineCode>disabled</InlineCode> disables every
            chip in it, whatever its kind; before, only the filter chips taking part in a selection
            were. It calls <InlineCode>onSelectionChange</InlineCode> only when the selection
            changes, and in a scrolling set the arrow keys bring the whole chip into view.
          </>,
          <>
            An <InlineCode>InputChip</InlineCode> with only <InlineCode>onPress</InlineCode> shows
            its hover, focus and pressed states; it showed none.
          </>,
          <>
            An outlined field&apos;s floated label sits in the middle of its notch, with 4px on each
            side, at both of the outline&apos;s widths. It applies to{' '}
            <InlineCode>TextField</InlineCode>, <InlineCode>Select</InlineCode>,{' '}
            <InlineCode>Autocomplete</InlineCode>, <InlineCode>DateField</InlineCode> and{' '}
            <InlineCode>TimeField</InlineCode>. Under reduced motion the outline changes width at
            once.
          </>,
          <>
            Enter or Space held long enough to repeat acts once: on a time picker&apos;s dial the
            repeat picked a minute after the hour, in a search bar it submitted the query as the
            view opened, and on a bottom sheet&apos;s drag handle it went on to the next size.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            <InlineCode>Avatar</InlineCode> takes a status ring:{' '}
            <InlineCode>statusRing=&quot;active&quot;</InlineCode> for something to see about the
            account (something new from it, a broadcast under way, the person speaking) and{' '}
            <InlineCode>&quot;inactive&quot;</InlineCode>, thinner and quieter, for nothing new.{' '}
            <InlineCode>statusRingLabel</InlineCode> says what it means in the avatar&apos;s
            accessible name. The ring is drawn outside the avatar, which keeps its size, follows its
            shape, and takes a colour or a gradient from its tokens.
          </>,
          <>
            The ring can be cut into segments, one for each thing there is to see:{' '}
            <InlineCode>statusRingSegments</InlineCode>, with{' '}
            <InlineCode>statusRingInactiveSegments</InlineCode> for the ones already seen.
          </>,
          <>
            <InlineCode>badgePlacement=&quot;bottom&quot;</InlineCode> puts the badge on the
            avatar&apos;s bottom edge as a pill, for a short word such as &quot;LIVE&quot;.
          </>,
          <>
            In an <InlineCode>AvatarGroup</InlineCode>, the avatar that holds keyboard focus is
            drawn above the rest, so nothing covers its focus indicator; an avatar in a hover card
            opened from the group is no longer part of it; and your own link around an avatar is
            named by the avatar&apos;s <InlineCode>alt</InlineCode> in the server&apos;s HTML too.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.6',
    date: '2026-11-13',
    summary: (
      <>
        Touch targets, and a page that is a pane scrolling by itself: every chip in a wrapping set
        keeps its 48px target, and the two scroll hooks hold up beside a side panel, on pages laid
        out without the pane and on pages that arrive slowly.
      </>
    ),
    sections: [
      {
        title: 'Components',
        items: [
          <>
            A wrapping <InlineCode>ChipSet</InlineCode> puts 16px between its rows instead of 8px
            (20px and 24px as <InlineCode>density</InlineCode> makes the chips smaller), so every
            chip takes presses over its full 48px touch target. At 8px the targets of two rows
            overlapped, and a chip with another under it was left with 40px. Chips in a row stay 8px
            apart, and a <InlineCode>gap-y-*</InlineCode> class brings the rows closer again.
          </>,
        ],
      },
      {
        title: 'Fixes',
        items: [
          <>
            <InlineCode>useScrollKeys</InlineCode> and <InlineCode>useScrollRestoration</InlineCode>{' '}
            follow the element behind their ref, so a frame can leave its pane out on some pages, or
            put another in its place. Before, the scroll keys kept going to the pane that had left,
            and going back from a page without the pane left it at its top.
          </>,
          <>
            <InlineCode>useScrollKeys</InlineCode> leaves the scroll keys with another scrolling
            element the person last pressed in, such as a side sheet&apos;s content, which is where
            the browser sends them. The pane is a Tab stop by what Tab can really reach: a hidden
            input, or a control in an inert part, no longer takes the stop from a page of text.
          </>,
          <>
            <InlineCode>useScrollRestoration</InlineCode> keeps a page&apos;s position through a
            slow return to it: going back again, or pressing a link, before the page was tall enough
            to reach its position no longer replaces what was kept. A reload restores only the page
            that was reloaded.
          </>,
          <>
            Leaving a scrolling <InlineCode>ChipSet</InlineCode> with Tab no longer scrolls its row
            to the far end.
          </>,
          <>
            A <InlineCode>TimePicker</InlineCode>&apos;s dial numbers are named as they are shown
            (&quot;05 minutes of 60&quot;), so someone who speaks to the page can ask for the number
            as it is written.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.5',
    date: '2026-11-12',
    summary: (
      <>
        <InlineCode>LocaleProvider</InlineCode>, one place to set the language dates, times and
        numbers are written in; in Windmorph Pro, <InlineCode>ConfirmDialog</InlineCode>, one dialog
        for &quot;are you sure?&quot;.
      </>
    ),
    sections: [
      {
        title: 'Components',
        items: [
          <>
            <InlineCode>LocaleProvider</InlineCode> sets the locale of every component below it: the
            order of a date, the 12- or 24-hour clock, digits and the first day of the week. Without
            it the components still follow the browser&apos;s language, which may not be the
            page&apos;s: an English page in a British browser got 24-hour time fields. Pass the
            page&apos;s language, the same on the server and in the browser.
          </>,
          <>
            <InlineCode>useLocale</InlineCode> returns the locale and its direction, for your own
            formatting, so your dates match the fields beside them.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            <InlineCode>ConfirmDialog</InlineCode>, one dialog for &quot;are you sure?&quot;: a
            question, what will happen, and two actions. Focus starts on Cancel, nothing closes it
            while the action runs, and a failure stays inside it with focus on the action, so Enter
            tries again. The action can return a promise, which sets the pending state by itself.
          </>,
          <>
            <InlineCode>ConfirmDialogActions</InlineCode>, the same row of actions as a part, for a
            form in a <InlineCode>Dialog</InlineCode>: Cancel, then one acting button that can
            submit and shows that it&apos;s working.
          </>,
          <>
            Pro&apos;s components follow <InlineCode>LocaleProvider</InlineCode> too.
          </>,
        ],
      },
      {
        title: 'Fixes',
        items: [
          <>
            A <InlineCode>DateField</InlineCode>, and the date pickers&apos; text input, write their
            text again when the locale changes. A server-rendered field moves from the server&apos;s{' '}
            <InlineCode>en-US</InlineCode> to the browser&apos;s language by itself, and kept{' '}
            <InlineCode>03/05/2030</InlineCode>, which a day-first browser then read as 3 May
            instead of 5 March when the field lost focus.
          </>,
          <>
            <InlineCode>Dialog</InlineCode> no longer takes <InlineCode>isEntering</InlineCode>, an
            option React Aria 3.53 added to the type its props extend; it did nothing.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.4',
    date: '2026-11-12',
    summary: (
      <>
        <InlineCode>LabelsProvider</InlineCode>, one place to translate the words components show or
        announce by themselves, and a <InlineCode>TimeField</InlineCode> that can open a list of
        times under the field; in Windmorph Pro, every component reads the same provider.
      </>
    ),
    sections: [
      {
        title: 'Components',
        items: [
          <>
            <InlineCode>LabelsProvider</InlineCode> sets the built-in words (&quot;Close&quot;,
            &quot;Error&quot;, the character count) for every component below it, keyed by
            component, so an app in another language writes them once. A component&apos;s own{' '}
            <InlineCode>labels</InlineCode> still wins, and <InlineCode>useLabels</InlineCode> reads
            the provider from a component of your own.
          </>,
          <>
            <InlineCode>TimeField</InlineCode> takes{' '}
            <InlineCode>presentation=&quot;docked&quot;</InlineCode>: on windows 600px wide or more
            its clock opens a list of times under the field, every half hour or every{' '}
            <InlineCode>step</InlineCode> minutes, for forms with many times. Narrower windows keep
            the dialog, and any time can still be typed.
          </>,
          <>
            <InlineCode>useScrollRestoration</InlineCode> and <InlineCode>useScrollKeys</InlineCode>
            , for a page that is a pane scrolling by itself, as in the app frame block: the
            pane&apos;s position comes back on back, forward and reload, and the scroll keys reach
            it while nothing has focus.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            Every component with <InlineCode>labels</InlineCode> reads{' '}
            <InlineCode>LabelsProvider</InlineCode> too, so Pro&apos;s words are translated in the
            same place as the core&apos;s.
          </>,
          <>
            <InlineCode>ShapedIcon</InlineCode> and <InlineCode>EmptyState</InlineCode> take{' '}
            <InlineCode>color=&quot;success&quot;</InlineCode> and{' '}
            <InlineCode>color=&quot;warning&quot;</InlineCode>, so an empty state that says
            &quot;all done&quot; can be green.
          </>,
          <>
            A <InlineCode>PhoneField</InlineCode> can be named by{' '}
            <InlineCode>aria-labelledby</InlineCode> alone, as the core&apos;s fields can.
          </>,
          <>
            A <InlineCode>ListDetailLayout</InlineCode> inside a pane that scrolls by itself can be
            told the height it has, so its list stays in view as the detail scrolls.
          </>,
        ],
      },
      {
        title: 'Fixes',
        items: [
          <>
            A selected <InlineCode>Menu</InlineCode> item&apos;s tick, icons and description follow
            the selected label&apos;s colour token, in <InlineCode>Select</InlineCode> and{' '}
            <InlineCode>Autocomplete</InlineCode> lists too, so an app that sets the selected
            colours no longer gets a tick in the old one.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.3',
    date: '2026-11-11',
    summary: (
      <>
        <InlineCode>MenuItem</InlineCode> links, and fixes for sliders named by a visible label,
        long text in fields, pressed buttons with an app&apos;s own animation and images in a
        rail&apos;s header; in Windmorph Pro, avatars that keep their size.
      </>
    ),
    sections: [
      {
        title: 'Components',
        items: [
          <>
            A <InlineCode>MenuItem</InlineCode> with <InlineCode>href</InlineCode> is a real link:
            it opens in a new tab and its address can be copied, <InlineCode>download</InlineCode>{' '}
            saves the file, and following it closes the menu.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            An <InlineCode>Avatar</InlineCode> showing a photo keeps its size wherever it&apos;s
            placed, so a large logo in a rail&apos;s header no longer covers the rail.
          </>,
          <>
            In an expanded or modal rail, a <InlineCode>NavigationRailGroup</InlineCode>&apos;s
            label matches the rail&apos;s other labels instead of reading as a heading.
          </>,
          <>
            A <InlineCode>DataTable</InlineCode>&apos;s compact rows break a long word, such as an
            email address, before the row&apos;s actions.
          </>,
        ],
      },
      {
        title: 'Fixes',
        items: [
          <>
            A <InlineCode>Slider</InlineCode> or <InlineCode>RangeSlider</InlineCode> named with{' '}
            <InlineCode>aria-labelledby</InlineCode> names each thumb by that label, not by its
            value.
          </>,
          <>
            A hint or value longer than a <InlineCode>TextField</InlineCode>,{' '}
            <InlineCode>Autocomplete</InlineCode>, <InlineCode>SearchField</InlineCode> or{' '}
            <InlineCode>SearchBar</InlineCode> ends in an ellipsis instead of being cut off
            mid-letter.
          </>,
          <>
            Pressing a button no longer changes the timing of a transition an app adds through{' '}
            <InlineCode>className</InlineCode>, or cuts it short.
          </>,
          <>
            Content in a <InlineCode>NavigationRail</InlineCode>&apos;s header keeps its own size:
            an image no longer grows to its natural width, and text stays on one line.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.2',
    date: '2026-11-10',
    summary: (
      <>
        <InlineCode>SearchField</InlineCode>, a search box that filters what&apos;s on the screen,
        and fixes for components first shown out of sight or set against the window&apos;s edge; in
        Windmorph Pro, <InlineCode>DataTable</InlineCode> columns that fit their content.
      </>
    ),
    sections: [
      {
        title: 'Components',
        items: [
          <>
            <InlineCode>SearchField</InlineCode> filters a page, a list or a table in place, drawn
            as the search bar&apos;s pill and filling its container. It never opens a search view:
            Escape clears it, Enter submits, and a clear button shows while there&apos;s text. It
            takes <InlineCode>density</InlineCode> like the other fields.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            <InlineCode>DataTable</InlineCode> columns take{' '}
            <InlineCode>width: &apos;fit&apos;</InlineCode>, sizing to the widest of their header
            and values, so translated text isn&apos;t cut short. A person&apos;s resize still wins,
            and a double-click on a resize handle (or R, then Enter) fits any column.
          </>,
          <>
            A <InlineCode>DataTable</InlineCode> or <InlineCode>DataGrid</InlineCode>&apos;s last
            row no longer draws a second line against the outline.
          </>,
          <>
            A hidden <InlineCode>SidePanelRail</InlineCode> on the window&apos;s edge no longer
            scrolls the page sideways, and the message fields&apos; tool rows no longer cut their
            buttons&apos; focus rings.
          </>,
        ],
      },
      {
        title: 'Fixes',
        items: [
          <>
            An expanded <InlineCode>NavigationRail</InlineCode> sizes itself to its labels exactly,
            measures again once fonts load or a hidden rail shows, and no longer springs open as the
            page loads.
          </>,
          <>
            A growing <InlineCode>TextField</InlineCode> first rendered out of sight keeps its
            height once shown, and a <InlineCode>DateRangePicker</InlineCode> opens on its
            range&apos;s month.
          </>,
          <>
            A switch <InlineCode>ListItem</InlineCode> that&apos;s on stays plain, as a settings
            row, with only its switch showing the state; checkbox and radio items keep the fill, and{' '}
            <InlineCode>selectedWhenChecked</InlineCode> picks either look.
          </>,
          <>
            A carousel item&apos;s focus ring is drawn inside it, so the first and last items&apos;
            rings are whole, and a collapsed toolbar by the window&apos;s edge no longer scrolls the
            page sideways.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.1',
    date: '2026-11-10',
    summary: (
      <>
        Navigation labels and theme changes as M3 Expressive draws them, a close icon an app can
        replace, and Windmorph Pro&apos;s <InlineCode>SidePanelRail</InlineCode>, with the Blocks
        section&apos;s app frame to build from.
      </>
    ),
    sections: [
      {
        title: 'Components',
        items: [
          <>
            <InlineCode>DialogHeader</InlineCode> takes <InlineCode>closeIcon</InlineCode>, to
            replace the full-screen close button&apos;s icon, as <InlineCode>SideSheet</InlineCode>{' '}
            and <InlineCode>BottomSheet</InlineCode> do.
          </>,
          <>
            A standard <InlineCode>SideSheet</InlineCode> takes{' '}
            <InlineCode>classNames.frame</InlineCode>, the box holding a detached sheet&apos;s
            margins, so an app can change the gap on one side.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            <InlineCode>SidePanelRail</InlineCode>, a strip of icon links or buttons at the
            window&apos;s end edge that hides to a small tab and can open a standard{' '}
            <InlineCode>SideSheet</InlineCode> beside the page.
          </>,
          <>
            <InlineCode>NavigationRailGroup</InlineCode> keeps one panel per rail, replacing its
            content as the pointer moves between destinations, and folds without a bounce.
          </>,
          <>
            <InlineCode>classNames</InlineCode> keys for every inner part of the data and navigation
            components, replaceable close and expand icons, and tokens for their remaining fixed
            widths and opacities.
          </>,
        ],
      },
      {
        title: 'Fixes',
        items: [
          <>
            A current <InlineCode>NavigationRail</InlineCode> or{' '}
            <InlineCode>NavigationBar</InlineCode> label keeps its regular weight, as M3 Expressive
            specifies; only its colour changes.
          </>,
          <>
            Changing the theme, mode or contrast through <InlineCode>ThemeProvider</InlineCode>{' '}
            updates every control at once, where buttons and other controls used to fade behind the
            page.
          </>,
          <>
            A disabled <InlineCode>Button</InlineCode> or <InlineCode>IconButton</InlineCode> link
            keeps <InlineCode>role=&quot;link&quot;</InlineCode> once its{' '}
            <InlineCode>href</InlineCode> is gone, so assistive technology still reads its name.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.2.0',
    date: '2026-11-09',
    summary: (
      <>
        <InlineCode>TimeField</InlineCode>, one navigation rail for every window size, and pieces
        for building anchored overlays, beside Windmorph Pro&apos;s data, calendar and navigation
        components.
      </>
    ),
    sections: [
      {
        title: 'Components',
        items: [
          <>
            <InlineCode>TimeField</InlineCode>, the time sibling of{' '}
            <InlineCode>DateField</InlineCode>: it reads forgiving typing and paste and opens the{' '}
            <InlineCode>TimePicker</InlineCode> in a dialog. <InlineCode>Time</InlineCode> and{' '}
            <InlineCode>parseTime</InlineCode> are exported, so an app needs no date library for it.
          </>,
          <>
            <InlineCode>NavigationRail</InlineCode> takes{' '}
            <InlineCode>hideOnCollapse=&quot;compact&quot;</InlineCode>, so one rail is the rail on
            larger windows and the drawer on a phone, and{' '}
            <InlineCode>useNavigationRail()</InlineCode> serves custom destinations.
          </>,
          <>
            <InlineCode>ButtonGroup</InlineCode> takes <InlineCode>fullWidth</InlineCode>: a
            connected group still spans its container by default, and{' '}
            <InlineCode>fullWidth=&#123;false&#125;</InlineCode> sizes it to its buttons.
          </>,
          <>
            <InlineCode>useRevealEntering</InlineCode>, <InlineCode>toAriaPlacement</InlineCode> and{' '}
            <InlineCode>closedByOverlayOptions</InlineCode> in{' '}
            <InlineCode>@windmorph/react/primitives</InlineCode>, for anchored overlays that behave
            as <InlineCode>Menu</InlineCode> does.
          </>,
        ],
      },
      {
        title: 'Windmorph Pro',
        items: [
          <>
            <InlineCode>DataTable</InlineCode>, <InlineCode>DataGrid</InlineCode>,{' '}
            <InlineCode>Calendar</InlineCode>, <InlineCode>TreeView</InlineCode>,{' '}
            <InlineCode>NavigationRailGroup</InlineCode>, <InlineCode>Popover</InlineCode> and{' '}
            <InlineCode>CopyField</InlineCode>, each with its own page here.
          </>,
        ],
      },
      {
        title: 'Fixes',
        items: [
          <>
            A <InlineCode>TextField</InlineCode> with <InlineCode>type</InlineCode>{' '}
            <InlineCode>date</InlineCode>, <InlineCode>time</InlineCode>,{' '}
            <InlineCode>datetime-local</InlineCode>, <InlineCode>month</InlineCode> or{' '}
            <InlineCode>week</InlineCode> floats its label while empty, so it no longer covers the
            format the browser draws.
          </>,
          <>
            <InlineCode>DialogContent</InlineCode> no longer clips the floated label of an outlined
            field placed first in a dialog.
          </>,
          <>
            A searchable <InlineCode>Select</InlineCode>&apos;s sheet keeps its search at the top
            while the options scroll under it.
          </>,
          <>
            A selected <InlineCode>NavigationRailItem</InlineCode> or{' '}
            <InlineCode>NavigationBarItem</InlineCode> keeps an explicit{' '}
            <InlineCode>aria-current</InlineCode>, for a destination that shows as current without
            being the page.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.1.2',
    date: '2026-11-07',
    summary: (
      <>
        Fixes from the first weeks in apps: server-rendered pages that stream keep their HTML on a
        dark device, date pickers read a selected today, and bottom sheets stay above the phone
        keyboard.
      </>
    ),
    sections: [
      {
        title: 'Fixes',
        items: [
          <>
            <InlineCode>ThemeProvider</InlineCode> no longer makes React discard server HTML
            streamed behind a Suspense boundary (a Next.js <InlineCode>loading.tsx</InlineCode>):
            with <InlineCode>mode=&quot;system&quot;</InlineCode> on a dark device, the page could
            show twice for a moment. <InlineCode>useTheme()</InlineCode> now resolves{' '}
            <InlineCode>resolvedMode</InlineCode> itself; the API is unchanged.
          </>,
          <>
            In development, <InlineCode>ThemeProvider</InlineCode> warns when a saved theme the
            server didn&apos;t render changes the theme while streamed content is still arriving,
            and names the fix: read the cookie with <InlineCode>getThemeFromCookies</InlineCode> and
            pass every value as a <InlineCode>default*</InlineCode> prop. The Next.js guide&apos;s
            example now passes <InlineCode>defaultDensity</InlineCode> too.
          </>,
          <>
            Date pickers: a selected day that is also today shows the selected day&apos;s on-primary
            text instead of today&apos;s primary text, which couldn&apos;t be read on the primary
            fill (modal and docked); the same for the current year and the ends of a range.
          </>,
          <>
            Bottom sheets stay above an on-screen keyboard and keep within what it leaves showing,
            and a searchable <InlineCode>Select</InlineCode>&apos;s sheet keeps its full height as
            the search filters, so its results are never hidden behind the keyboard.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.1.1',
    date: '2026-10-28',
    summary: (
      <>
        Published from GitHub Actions with npm provenance, so the package on npm links to the commit
        and build it came from. No code changes from 0.1.0.
      </>
    ),
    sections: [],
  },
  {
    version: '0.1.0',
    date: '2026-10-27',
    summary: (
      <>
        The first release: Material Design 3 Expressive for React, with {CORE_PAGE_COUNT} documented
        component families, six themes, component tokens, the Expressive motion system and shapes,
        and Next.js support.
      </>
    ),
    sections: [
      {
        title: 'Components',
        items: [
          <>
            The M3 Expressive set: buttons in five sizes with round and square shapes, toggles and a
            press morph; icon buttons, button groups (with an overflow menu), split buttons, FABs
            and the FAB menu.
          </>,
          <>
            Inputs and selection: text fields, select and autocomplete, checkboxes, radios,
            switches, sliders (including range, vertical and centred), chips, and date and time
            pickers, docked or in a dialog.
          </>,
          <>
            Containment, navigation and feedback: cards, dialogs, menus (with submenus and context
            menus), sheets, lists (with sections), the carousel, dividers (with an optional label),
            the navigation rail, the flexible navigation bar, tabs, top app bars, search, docked and
            floating toolbars, snackbars, tooltips, badges, progress indicators (including wavy),
            the loading indicator and <InlineCode>PullToRefresh</InlineCode>.
          </>,
          <>
            Components adapt to the window: <InlineCode>SearchBar</InlineCode> opens a full-screen
            view on phones and a docked one on larger windows (
            <InlineCode>view=&quot;auto&quot;</InlineCode>, the default), and a menu or select can
            open as a bottom sheet on phones, where a submenu replaces the menu, with a back button.
          </>,
        ],
      },
      {
        title: 'Checked against the spec',
        items: [
          <>
            Design intent comes from m3.material.io; sizes, colours, shapes and springs come from
            the Jetpack Compose Material 3 token files. Where the library differs from Compose, the
            component&apos;s API page says how and why, and the Spec status page lists it.
          </>,
          <>
            Deprecated components are left out on purpose: the navigation drawer, the original
            navigation bar, the small FAB, the segmented button and the bottom app bar each have an
            Expressive replacement.
          </>,
        ],
      },
      {
        title: 'Themes and tokens',
        items: [
          <>
            Six built-in themes generated with the 2025 colour spec, each in light and dark and at
            standard, medium and high contrast, plus success and warning colours.
          </>,
          <>
            <InlineCode>ThemeProvider</InlineCode>, <InlineCode>ThemeScope</InlineCode> for a themed
            subtree, <InlineCode>createTheme</InlineCode> for a theme of your own and a CLI that
            writes it to static CSS.
          </>,
          <>
            Density, as M3 defines it: <InlineCode>density</InlineCode> from 0 to −3 on{' '}
            <InlineCode>ThemeProvider</InlineCode>, a <InlineCode>ThemeScope</InlineCode> or a
            single component makes fields, menus, controls, lists and tabs more compact, 4px a step,
            while touch targets stay 48px.
          </>,
          <>
            No theme flash: the theme is read from a cookie on the server, or applied before first
            paint by <InlineCode>ThemeScript</InlineCode> on static sites.
          </>,
          <>
            Component tokens: M3&apos;s component tokens as CSS variables, such as{' '}
            <InlineCode>--md-comp-dialog-container-color</InlineCode>. They restyle every instance
            of a component from CSS, for the whole app, per theme or inside any element, without a
            class on each one.
          </>,
          <>
            Text follows the reader&apos;s browser font size: the type scale is in rem, while sizes,
            padding and corners stay in px. Containers with text grow to fit it, up to 200% text.
          </>,
        ],
      },
      {
        title: 'Motion and shape',
        items: [
          <>
            The expressive and standard motion schemes, with spatial and effects springs at three
            speeds, as CSS <InlineCode>linear()</InlineCode> easings and as Motion springs.
          </>,
          <>
            The 35 Expressive shapes and shape morphing, from a port of Android&apos;s{' '}
            <InlineCode>graphics.shapes</InlineCode> library.
          </>,
          <>
            Reduced motion is respected everywhere: slides, size and shape changes, morphs and
            rotations happen at once, while fades, colours and essential motion (progress, drags, a
            pull) stay.
          </>,
        ],
      },
      {
        title: 'Customisation',
        items: [
          <>
            <InlineCode>className</InlineCode> styles a component&apos;s outermost element and{' '}
            <InlineCode>classNames</InlineCode> styles its parts, and your classes always win over
            the library&apos;s. Overlays such as dialogs, menus, sheets and tooltips take{' '}
            <InlineCode>className</InlineCode> and <InlineCode>style</InlineCode> on their outermost
            element; style their surface with <InlineCode>classNames.panel</InlineCode>.
          </>,
          <>
            Layout safety: layout classes such as <InlineCode>fixed</InlineCode>,{' '}
            <InlineCode>overflow-hidden</InlineCode>, <InlineCode>w-full</InlineCode> or a transform
            move or size a component without hiding, clipping or breaking its parts.
          </>,
          <>
            Every built-in word a component shows or announces comes from its{' '}
            <InlineCode>labels</InlineCode> prop, in English by default, so it can be translated.
          </>,
          <>
            Components expose their states as <InlineCode>data-*</InlineCode> attributes, and those
            with state work controlled or uncontrolled.
          </>,
        ],
      },
      {
        title: 'Accessibility',
        items: [
          <>
            Built on React Aria: WCAG 2.2 AA, full keyboard support, visible focus rings, 48px touch
            targets and right-to-left layouts.
          </>,
          <>Components that need an accessible name require one in their types.</>,
        ],
      },
      {
        title: 'Frameworks, styling and size',
        items: [
          <>
            React 19 with Tailwind CSS v4, or a precompiled stylesheet for projects without
            Tailwind.
          </>,
          <>
            Next.js App Router and Pages Router: <InlineCode>&quot;use client&quot;</InlineCode>{' '}
            kept per file, every export importable from a Server Component, cookie theming and{' '}
            <InlineCode>NextRouterProvider</InlineCode> for client routing.
          </>,
          <>
            Parts that are not always needed load on demand: built-in tooltips, a menu&apos;s bottom
            sheet, a button group&apos;s overflow menu and the loading indicators inside fields and{' '}
            <InlineCode>PullToRefresh</InlineCode>. They also preload when the browser is first
            idle, so the first hover or open is usually instant.
          </>,
          <>
            Tested on Chrome and Edge. Safari 17.5+ and Firefox 129+ are supported targets, with
            full testing coming next.
          </>,
        ],
      },
    ],
  },
];

/** A version's anchor on the "What's new" page: `0.1.0` → `v0-1-0`. */
export function releaseAnchor(version: string): string {
  return `v${version.replace(/\./g, '-')}`;
}
