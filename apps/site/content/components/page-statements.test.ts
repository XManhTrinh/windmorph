import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { minimumVersion } from '../../lib/pro-package';

/**
 * Sentences a release made false, or left out, once stayed on the pages for weeks: the props
 * tables follow the code by themselves, prose doesn't. Each row holds one page to what the
 * library does today: words it must not say again, and words it needs. A change that makes a
 * row wrong is a change of behaviour, so the page's text changes with it.
 */
interface Statement {
  /** The file, from `apps/site`. */
  file: string;
  /** Words that were true once. */
  not?: readonly RegExp[];
  /** Words the page needs. */
  says?: readonly RegExp[];
  why: string;
}

const STATEMENTS: readonly Statement[] = [
  {
    file: 'content/components/tabs.tsx',
    not: [/avoid it when the panel holds swipeable content/],
    says: [/keeps its swipes/, /touch-action: pan-y or none/],
    why: 'a swipeable panel leaves alone what is swiped itself',
  },
  {
    file: 'content/components/accessibility/tabs.ts',
    not: [/Leave `swipeable` off/],
    says: [/two fingers zoom the page/],
    why: 'a swipeable panel leaves alone what is swiped itself',
  },
  {
    file: 'content/components/menu.tsx',
    says: [/In a bottom sheet a menu shows the standard colours/],
    why: "a menu in a sheet lies on the sheet's own surface",
  },
  {
    file: 'content/components/top-app-bar.tsx',
    says: [/looks it up again each time it renders/],
    why: 'the scroll container can come later than the bar',
  },
  {
    file: 'content/components/slider.tsx',
    says: [/go back together/],
    why: "a form's reset sets a range at once",
  },
  {
    file: 'content/components/autocomplete.tsx',
    says: [
      /not the option's key/,
      /the choices aren't sent/,
      /called only when the choices change/,
      /sends that option's text/,
      /defaultInputValue instead/,
    ],
    why: 'what a form gets from it, and when onChange is called',
  },
  {
    file: 'content/components/date-picker.tsx',
    not: [
      /Anything else pasted/,
      /asks for its first one through/,
      /a year has four digits, from 1000 on\./,
    ],
    says: [
      /eight digits alone \(20301231\)/,
      /a time after the date/,
      /day-first one in a year-first field/,
      /its last two/,
      /A controlled one keeps its value/,
      /in another calendar is converted/,
    ],
    why: 'what a typed or pasted date is read as, and what a reset and another calendar do',
  },
  {
    file: 'content/components/time-field.tsx',
    not: [/back to its default time/],
    says: [/A controlled one keeps its value/],
    why: "a form's reset leaves a controlled time alone",
  },
  {
    file: 'components/saved-default.tsx',
    says: [/shows and sends that/, /in either order/],
    why: 'a field takes the default that comes with a save, as an input does',
  },
  {
    file: 'content/components/accessibility/menu.ts',
    not: [/a 3px `secondary` outline drawn within/],
    says: [/content colour when it is selected|headline's colour on a selected item/],
    why: "the focus ring takes the content's colour on a coloured fill",
  },
  {
    file: 'content/components/accessibility/list.ts',
    not: [/a 3px `secondary` outline drawn within/],
    says: [/content colour when it is selected|headline's colour on a selected item/],
    why: "the focus ring takes the content's colour on a coloured fill",
  },
  {
    file: 'content/components/accessibility/chips.ts',
    says: [/in the chip's content colour when the chip is selected/],
    why: "the focus ring takes the content's colour on a coloured fill",
  },
  {
    file: 'content/components/accessibility/toolbars.ts',
    says: [/on-primary-container/],
    why: "the focus ring takes the content's colour on a coloured fill",
  },
  {
    file: 'content/components/accessibility/time-picker.ts',
    says: [/in `on-primary` on the chosen number/],
    why: "the focus ring takes the content's colour on a coloured fill",
  },
  {
    file: 'content/components/accessibility/date-picker.ts',
    says: [/A day of a chosen range draws it inside/],
    why: "the focus ring takes the content's colour on a coloured fill",
  },
  {
    file: 'content/components/accessibility/select.ts',
    says: [/a chosen one in its label's colour/, /Choices can always be removed/],
    why: 'the ring on a chosen option, and choices past the limit',
  },
  {
    file: 'content/components/accessibility/autocomplete.ts',
    says: [
      /a chosen one in its label's colour/,
      /Choices can always be removed/,
      /the one before it when it was the last/,
    ],
    why: 'the ring on a chosen option, choices past the limit, and focus after a chip',
  },
  {
    file: 'app/(docs)/accessibility/page.tsx',
    says: [/own content colour on a coloured fill/],
    why: "the focus ring takes the content's colour on a coloured fill",
  },
  {
    file: 'content/components/accessibility/tooltip.ts',
    says: [/as long as hover or focus holds the tooltip/],
    why: 'a long press closes no tooltip held another way',
  },
  {
    file: 'content/components/button-group.tsx',
    says: [/makes every button as tall as its own, icon buttons too/, /h-full on them/],
    why: 'a connected group stays level when a label wraps',
  },
  {
    file: 'content/components/date-picker.tsx',
    not: [/the caret stays where it is when a part/],
    says: [
      /a part corrected in the middle changes alone/,
      /read as that in every locale/,
      /Resetting the form/,
      /confirm button of your own still saves the last one/,
      /Gregorian calendar/,
      /two fingers zoom/,
    ],
    why: 'typed dates, form resets, Save and the calendar, as the fields have them now',
  },
  {
    file: 'content/components/picker-dialog.tsx',
    says: [/before the date is read/, /runs once for each opening/, /Save is never disabled/],
    why: 'an OK that reads what is typed first, and saves once',
  },
  {
    file: 'content/components/date-picker.tsx',
    says: [/an emptied field shows the format error/, /the start's reason, or else the end's/],
    why: 'the pickers tell the app what their typed fields refuse, a cleared date too',
  },
  {
    file: 'content/components/time-field.tsx',
    says: [/onInvalidChange\(invalid, reason\)/],
    why: 'an optional time typed wrongly can hold a form back',
  },
  {
    file: 'content/components/time-picker.tsx',
    says: [/onInvalidChange\(invalid, reason\)/],
    why: 'a typed hour of 25 holds the app’s own Save',
  },
  {
    file: 'content/components/accessibility/date-picker.ts',
    not: [/focus on the current year\./],
    says: [
      /nearest one that can be picked/,
      /keeps the dialog open/,
      /leaves the others as they are/,
      /Two fingers zoom/,
    ],
    why: "the pickers' keys, focus and gestures, as they are now",
  },
  {
    file: 'content/components/picker-dialog.tsx',
    says: [/wait for a date or time the picker refuses/],
    why: 'the dialog never saves a date its field does not show',
  },
  {
    file: 'content/components/accessibility/picker-dialog.ts',
    says: [/keeps the dialog open/],
    why: 'the dialog never saves a date its field does not show',
  },
  {
    file: 'content/components/time-field.tsx',
    says: [/15 h 30/, /digits of any script/, /Resetting the form/],
    why: "it reads the locale's own writing, and follows a form's reset",
  },
  {
    file: 'content/components/accessibility/autocomplete.ts',
    says: [/`maxSelections` is set/, /moves focus to the next chip/],
    why: 'Escape with maxSelections, and where focus goes after a chip',
  },
  {
    file: 'content/components/tooltip.tsx',
    not: [/until 500ms after the last one closed/],
    says: [/until 500ms after the pointer or focus left the last one/],
    why: 'the quick reopening counts from the leaving, not the closing',
  },
  {
    file: 'content/components/alert.tsx',
    not: [/the alert is at least 480px wide/],
    says: [/480px for its content/],
    why: 'a container query leaves out the padding and the border',
  },
  {
    file: 'content/components/button.tsx',
    not: [/A height class of your own/],
    says: [
      /A height class with a length/,
      /h-auto, h-full and the like keep it/,
      /whitespace-nowrap/,
    ],
    why: "an app's height and one-line label win over the wrapping label",
  },
  {
    file: 'content/components/time-field.tsx',
    not: [/the value is unchanged until/],
    says: [/onChange\(null\)/],
    why: 'text the field refuses is no time, and the app hears null',
  },
  {
    file: 'content/components/button.tsx',
    not: [
      /never wraps or truncates/,
      /XS and S buttons are at least/,
      /the layout height stays 32/,
    ],
    says: [/wraps/, /32, 40, 56, 96 and 136px/],
    why: 'a label too long for its button wraps, and every size is a least height',
  },
  {
    file: 'app/(docs)/accessibility/page.tsx',
    not: [/their layout height stays 32/],
    why: 'XS and S buttons grow with a label that wraps',
  },
  {
    file: 'content/components/split-button.tsx',
    not: [/added to any hover or focus layer/],
    says: [/replaces a weaker hover or focus layer/],
    why: 'one state layer is painted at a time',
  },
  {
    file: 'content/components/select.tsx',
    not: [/above, control the menu/],
    says: [/without opening the menu/, /first focus/],
    why: 'autoFocus focuses the field only, in a dialog too',
  },
  {
    file: 'content/components/accessibility/select.ts',
    says: [/autoFocus/],
    why: 'autoFocus focuses the field only, in a dialog too',
  },
  {
    file: 'content/components/date-picker.tsx',
    not: [
      /month in the locale's order, as/,
      /the hint, the placeholder and the typed text follow it/,
    ],
    says: [/order, or dateOrder's/, /what a form submits follow it/],
    why: 'dateOrder sets the typed order, and what a form submits',
  },
  {
    file: 'app/(docs)/api-conventions/page.tsx',
    not: [/the placeholder and the typed text follow it/],
    says: [/what a form submits follow it/],
    why: 'dateOrder sets what a form submits too',
  },
  {
    file: 'content/components/accessibility/date-picker.ts',
    says: [/left to right on a right-to-left page/],
    why: 'the typed date keeps its direction',
  },
  {
    file: 'content/components/accessibility/autocomplete.ts',
    says: [/With no option highlighted it closes the menu/],
    why: 'Enter has two answers',
  },
  {
    file: 'content/components/accessibility/snackbar.ts',
    says: [/inverse-primary/],
    why: "the focus rings show on the snackbar's dark ground",
  },
  ...[
    'app/(docs)/getting-started/page.tsx',
    '../../README.md',
    '../../packages/react/README.md',
  ].map((file) => ({
    file,
    not: [/0\.1\.0 is tested/, /tested on Chrome and Edge/],
    says: [
      /Chrome and Edge 113\+, Safari 17\.5\+ and Firefox 129\+/,
      /tested in Chromium, the engine of Chrome and Edge/,
    ],
    why: 'the tests run in Chromium at every version, and in part in the other two engines',
  })),
  {
    file: 'app/(docs)/charts/page.tsx',
    // Only the version the charts arrived in is typed: the rest come from the installed package.
    not: [
      /describes \d/,
      /needs @windmorph\/react \d/,
      /motion \d/,
      /minimumVersion\(PRO_PACKAGE\.motionRange\)/,
    ],
    says: [/spec: '2021'/, /\{PRO_PACKAGE\.motionRange\}/],
    why: "the versions are the installed package's, and the palette follows a theme's spec",
  },
  {
    file: 'app/(docs)/pro/page.tsx',
    not: [/The same minor version/, /at the same minor version/, /both are released together/],
    says: [/update both packages together/i],
    why: "Pro needs a core in its peer range, releases alone too, and its compiled CSS holds the core's",
  },
  {
    file: 'content/components/video-player.tsx',
    says: [/wm-on-media-container/],
    why: "a pill in topEnd takes the controls' own container from a class, not a private variable",
  },
  {
    file: 'content/components/data-table.tsx',
    not: [/180px until/],
    says: [/an estimate from its heading and longest value/, /the last column takes/],
    why: "a fit column's first width is an estimate, and some column always takes the spare room",
  },
  {
    file: 'content/components/accessibility/avatar.ts',
    not: [/always has a touch target/],
    says: [/touchTarget=\{false\}/, /WCAG 2\.5\.8/],
    why: 'touchTarget={false} takes the 48px target away',
  },
  {
    file: 'content/components/accessibility/video-player.ts',
    not: [
      /said politely, each time,/,
      /focus moves first to the bar's Play/,
      /`inView="play"`, the video starts muted where the browser insists/,
    ],
    says: [
      /Shift \+ P/,
      /where `layout` puts `playPause` in the middle/i,
      /skipMark="scrubber"/,
      /beside the top bar and then the bar .*, the top end corner, an overlay, the middle, the foot's corners, the scrubber/,
      /topEnd/,
      /muted=\{false\}/,
    ],
    why: 'Previous, the skip total, controls placed by layout, and sound in view',
  },
  {
    file: 'content/components/rich-message-field.tsx',
    says: [/a quote can hold/i, /a quote's blocks/],
    why: 'quotes hold lists and code blocks, and parseMarkers gives them as blocks',
  },
  {
    file: 'content/components/alert.tsx',
    says: [/one-line message/, /data-one-line/],
    why: 'the icon, the actions and the close button share the line of a one-line message',
  },
  {
    file: 'content/components/accessibility/list-detail-layout.ts',
    says: [/From 840px of its width, neither pane takes focus/],
    why: 'the panes take focus only while one shows, so no ring is drawn round a whole column',
  },
  {
    file: 'content/components/accessibility/media-time-slider.ts',
    says: [/thumbLabel/],
    why: "the pill's text is hidden from assistive tech, so the app says it",
  },
  {
    file: 'content/components/emoji-picker.tsx',
    not: [/an emoticon followed by a space becomes/, /In a MessageField, undo gives back/],
    says: [/loses focus/, /onSubmit/, /\^\^/, /'\^_\^': '😊'/, /stays as typed/],
    why: 'an emoticon at the end of the text converts too, and an app adds its own',
  },
  {
    file: 'content/components/accessibility/emoji-picker.ts',
    says: [/emoticon/],
    why: 'text that changes as it is typed can be put back',
  },
  {
    file: 'content/components/accessibility/message-field.ts',
    says: [/emoticon/],
    why: 'text that changes as it is typed can be put back',
  },
  {
    file: 'content/components/video-player.tsx',
    not: [/A new source \(another quality\)/],
    says: [
      /Play wears the mark instead/,
      /unless it rests on a bar or the scrubber/,
      /as Play and K do/,
      /a video that was paused stays paused/,
      /the scrubber stand there too/,
      /wins over it/,
      /which stays paused, also when it had failed/,
      /renewed in onError plays on/,
      /isn't called with 0/,
      /unless it is watched in picture-in-picture/,
      /rests on a bar or the scrubber/,
      /ends the total without a word/,
      /A held key acts once/,
      /its own language's direction/,
      /Previous, Next, Captions, Mute/,
      /leaving the view doesn't pause it/,
      /go to the settings when no place names them/,
      /labels\.forward get the seconds/,
    ],
    why: "what the player keeps, what it leaves alone, and what a layout can't lose",
  },
  {
    file: 'content/components/video-player.tsx',
    says: [
      /depends on the browser, the device and the video/,
      /that the device can fetch by itself/,
      /In Safari, castSource stands in a second/,
      /leave room for it/,
      /Keep it clear of your own bars/,
      /in a layout that stays as the page changes/,
      /Keep its place laid out/,
    ],
    why: 'what a television and the small player need of the app',
  },
  {
    file: 'content/components/accessibility/video-player.ts',
    says: [/Down leaves a muted video muted/, /A held key acts once/, /keeps focus through a wait/],
    why: 'keys held down, and focus that stays with its control',
  },
  {
    file: 'content/components/accessibility/video-player-settings.ts',
    says: [/focus moves to the slider/],
    why: 'focus was lost as Slower or Faster turned off',
  },
  {
    file: 'content/components/media-time-slider.tsx',
    says: [/-pill-label-size/, /With Alt, Control or Command/, /that isn't a number is the start/],
    why: "the pill's label, move keys with a modifier, and a value between two sources",
  },
  {
    file: 'content/components/accessibility/media-time-slider.ts',
    says: [/With Alt, Control or Command/],
    why: 'move keys with a modifier reach the page',
  },
  {
    file: 'content/components/media-viewer.tsx',
    says: [/or over once it ended/],
    why: 'a video that ended starts over',
  },
  {
    file: 'content/components/media-viewer.tsx',
    not: [/Photo 2 of 7/, /title-large/, /Previous and Next are tonal/, /the zoom buttons go/],
    says: [/The photo has the window/, /labels\.count/, /Two fingers sideways on a trackpad/],
    why: 'the viewer gives the photo the window (Pro 0.2.50)',
  },
  {
    file: 'content/components/accessibility/media-viewer.ts',
    not: [/56px tonal/, /disappear at the first and last photo/],
    says: [/the first press only brings them back/, /grayed and keeps the focus/],
    why: 'the controls hide, and an arrow at the end stays (Pro 0.2.50)',
  },
  {
    file: 'content/components/accessibility/media-viewer.ts',
    says: [/a light ring between dark edges/],
    why: 'one colour was hard to see over a bright photo',
  },
  {
    file: 'content/components/accessibility/media-grid.ts',
    not: [/`secondary` outline drawn inset/],
    says: [/one light and one dark/],
    why: 'one colour was hard to see over a bright photo',
  },
  {
    file: 'content/components/accessibility/media-upload-grid.ts',
    not: [/`secondary` outline drawn inset/],
    says: [/one light and one dark/],
    why: 'one colour was hard to see over a bright photo',
  },
  {
    file: 'content/components/emoji-picker.tsx',
    says: [/one that a word goes on from stays as typed/],
    why: 'a send or a blur leaves an emoticon inside a word',
  },
  {
    file: 'content/components/rich-message-field.tsx',
    says: [
      /its plain lines, is deprecated/,
      /its first number/,
      /2\*3\*4 stays as typed/,
      /with maxLength, not with a value cut short/,
      /starts a new undo history/,
      /It isn't a form control/,
      /leave the field, also from inside a list/,
      /isReadOnly/,
    ],
    why: 'what the format holds, a controlled text, forms, Tab in a list and a read-only field',
  },
  {
    file: 'content/components/accessibility/rich-message-field.ts',
    says: [/Leaves the field, also from inside a list/],
    why: 'Tab nested the list item',
  },
  {
    file: 'content/components/message-field.tsx',
    says: [/Without value, a reset of its form/, /the text is yours to reset/],
    why: "the field follows a form's reset",
  },
  {
    file: 'content/components/message-field.tsx',
    says: [/leaves focus on Send, it comes once focus moves on/],
    why: 'Send keeps focus after a send by key, so emptyAction waits',
  },
  {
    file: 'content/components/accessibility/alert.ts',
    says: [/`--md-sys-focus-indicator-color` where the app sets it/],
    why: "its own focus ring follows the core's colour token",
  },
  {
    file: 'content/components/accessibility/list-detail-layout.ts',
    says: [/`--md-sys-focus-indicator-color` where the app sets it/],
    why: "its own focus ring follows the core's colour token",
  },
  {
    file: 'content/components/accessibility/load-more.ts',
    says: [/`--md-sys-focus-indicator-color` where the app sets it/],
    why: "its own focus ring follows the core's colour token",
  },
  {
    file: 'content/components/accessibility/tag.ts',
    says: [/`--md-sys-focus-indicator-color` where the app sets it/],
    why: "its own focus ring follows the core's colour token",
  },
  {
    file: 'content/components/accessibility/reorder-list.ts',
    says: [/`--md-sys-focus-indicator-color` where the app sets it/],
    why: "its own focus ring follows the core's colour token",
  },
  {
    file: 'content/components/accessibility/data-grid.ts',
    says: [/`--md-sys-focus-indicator-color` where the app sets it/],
    why: "its own focus ring follows the core's colour token",
  },
  {
    file: 'content/components/accessibility/rich-message-field.ts',
    says: [/`--md-sys-focus-indicator-color` where the app sets it/],
    why: "its own focus ring follows the core's colour token",
  },
  {
    file: 'content/components/accessibility/props-table.ts',
    not: [/a 3px `secondary` outline/],
    says: [/`--md-sys-focus-indicator-color` where the app sets it/],
    why: "its own focus ring follows the core's colour token",
  },
  {
    file: 'content/components/popover.tsx',
    says: [/among the page's open popups/, /useOpenPopupBoxes/],
    why: 'what floats over the page keeps clear of it',
  },
  {
    file: 'content/components/reaction-picker.tsx',
    says: [/among the page's open popups/, /useOpenPopupBoxes/],
    why: 'what floats over the page keeps clear of it',
  },
  {
    file: 'content/components/emoji-picker.tsx',
    says: [/among the page's open popups/, /useOpenPopupBoxes/],
    why: 'what floats over the page keeps clear of it',
  },
  {
    file: 'content/components/accessibility/phone-field.ts',
    says: [
      /`labels.required` or the browser's own words/,
      /takes focus if it is the first invalid field/,
    ],
    why: 'a required number stops the form',
  },
  {
    file: 'content/components/accessibility/pin-input.ts',
    says: [/With `required`, set an `errorMessage`/, /takes focus if it is the first invalid one/],
    why: 'a required code stops the form',
  },
  {
    file: 'content/components/featured-carousel.tsx',
    says: [
      /up to 3 seconds later/,
      /Where several show whole/,
      /slides added or removed give the current one another place/,
    ],
    why: 'when onIndexChange is called, and how late an app can follow it',
  },
  {
    file: 'content/components/accessibility/media-viewer.ts',
    says: [/out of the way while a video’s settings/],
    why: 'Previous and Next lay over the settings of a video',
  },
  {
    file: 'content/components/rich-message-field.tsx',
    says: [/One copied from FormattedText is pasted as its words/],
    why: 'a copied mention keeps its person only where its id is in the page',
  },
  {
    file: 'content/components/accessibility/message-field.ts',
    not: [/Focus and the caret stay in the text/],
    says: [/docked below the field, it stays on Send/],
    why: 'focus fell to the page',
  },
  {
    file: 'content/components/phone-field.tsx',
    not: [/from being sent empty/],
    says: [
      /A disabled field sends nothing/,
      /back, with its country/,
      /a form isn't sent while there is no number/,
      /labels\.required/,
      /Digits of any script/,
      /With no country chosen/,
    ],
    why: 'what a form gets from it, and what it reads',
  },
  {
    file: 'content/components/pin-input.tsx',
    not: [/from being sent empty/],
    says: [
      /so it can submit the form/,
      /never onComplete/,
      /a form isn't sent while the code is empty/,
      /Digits of any script/,
    ],
    why: 'what a form gets from it, and what it reads',
  },
  {
    file: 'content/components/data-table.tsx',
    says: [
      /a width under 80 stays as it is/,
      /Several grow columns share it/,
      /fits the column again/,
      /isn't counted or given to a bulk action/,
      /selects one row over all pages/,
      /goes by the day the cell shows/,
      /names your own font's digits/,
      /verticalAlign: 'top'/,
    ],
    why: 'widths within their limits, rows that are gone, and the day a filter goes by',
  },
  {
    file: 'content/components/accessibility/data-table.ts',
    says: [/stays in the table when what had it goes/],
    why: 'focus fell to the page',
  },
  {
    file: 'content/components/data-grid.tsx',
    says: [
      /Pressing another cell saves the edit/,
      /doesn't call onCellChange/,
      /A custom editor saves with commit/,
      /digits of any script/,
      /a corrected text is read again/,
      /The range is cleared/,
      /the same id for as long as it lives/,
    ],
    why: 'when an edit saves, when it ends, and what clears the range',
  },
  {
    file: 'content/components/data-grid.tsx',
    not: [/without saving it/],
    says: [
      /The grid keeps the text of a text or number editor/,
      /never saves it by itself/,
      /one value pasted over a range fills the range/,
      /labels\.pastedWithRefused/,
      /Alt \+ Enter goes to a cell's first control/,
    ],
    why: 'a cut-off edit lost its text; how a paste is read and told',
  },
  {
    file: 'content/components/accessibility/data-grid.ts',
    not: [/on a row header, moves to its controls/],
    says: [
      /holds it until the rows are back/,
      /leaves focus where it was pressed/,
      /Alt \+ Enter/,
      /described as "Unsaved text"/,
    ],
    why: 'focus fell to the page, and controls in cells had no key',
  },
  {
    file: 'content/components/tree-view.tsx',
    says: [/once the children are in items/],
    why: 'a folder with nothing in it showed Loading for ever',
  },
  {
    file: 'content/components/calendar.tsx',
    says: [
      /Save such an event from days instead/,
      /into the all-day row/,
      /onDateChange isn't called for that/,
    ],
    why: 'an all-day event saved by its end grew a day; the day a served calendar opens on',
  },
  {
    file: 'content/components/accessibility/calendar.ts',
    says: [/Activates it, as Enter does/, /Control, Alt or Command is the browser’s/],
    why: 'Space on an event scrolled the page, and Alt with an arrow moved a cell',
  },
  {
    file: 'content/components/accessibility/calendar.ts',
    says: [/shows the focus ring over its events/, /hands focus to its cell/],
    why: "the focused day couldn't be seen, and focus fell to the page",
  },
  {
    file: 'content/components/collapse.tsx',
    says: [/goes back to the control that opened it/],
    why: 'focus fell to the page',
  },
  {
    file: 'content/components/accessibility/collapse.ts',
    not: [/It moves no focus itself/, /focus is lost as it turns/],
    says: [/hands it back to the control that opened it/, /focus never goes to a text box/],
    why: 'focus fell to the page',
  },
  {
    file: 'content/components/reorder-list.tsx',
    says: [/the one that has focus keeps it/],
    why: 'a disabled handle dropped focus',
  },
  {
    file: 'content/components/accessibility/reorder-list.ts',
    not: [/handles are disabled buttons/],
    says: [/In the open menu they move through its items/, /`aria-disabled` buttons/],
    why: 'the arrow keys moved the row under its open menu',
  },
  {
    file: 'content/components/popover.tsx',
    says: [/keeps the form it opened in/],
    why: 'turning a phone emptied its fields',
  },
  {
    file: 'content/components/accessibility/popover.ts',
    says: [/it goes to the panel, which shows the focus ring/],
    why: 'nothing showed where focus was',
  },
  {
    file: 'content/components/load-more.tsx',
    says: [/even when the data is already there/],
    why: 'auto loaded once and stopped',
  },
  {
    file: 'content/components/image-crop.tsx',
    says: [/stays the same part of the photo/],
    why: 'the crop moved as the frame changed size',
  },
  {
    file: 'content/components/accessibility/image-crop.ts',
    says: [/the keys stay the browser's/],
    why: 'the photo took the page zoom keys',
  },
  {
    file: 'content/components/copy-field.tsx',
    says: [/isn't a failed copy/],
    why: "the app's own error showed as a failed copy",
  },
  {
    file: 'content/components/list-detail-layout.tsx',
    says: [/focus stays on the pane that has it/],
    why: 'focus fell to the page as the layout widened',
  },
  {
    file: 'content/components/accessibility/list-detail-layout.ts',
    says: [/keeps it until focus moves on/],
    why: 'focus fell to the page as the layout widened',
  },
  {
    file: 'content/components/file-trigger.tsx',
    says: [/FilePickerPointerType is its type/],
    why: 'the type is exported',
  },
];

/** A page's source as it reads: no tags, no JSX spaces, entities as characters, one line. */
function prose(file: string): string {
  return readFileSync(resolve(process.cwd(), file), 'utf8')
    .replaceAll(/\{(['"])\s+\1\}/g, ' ')
    .replaceAll(/\{(['"`])(.*?)\1\}/g, '$2')
    .replaceAll(/<\/?[A-Za-z][^>]*>/g, '')
    .replaceAll('&apos;', "'")
    .replaceAll('&quot;', '"')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll(/\s+/g, ' ');
}

describe("the package README's peer dependencies", () => {
  const { peerDependencies } = JSON.parse(
    readFileSync(resolve(process.cwd(), '../../packages/react/package.json'), 'utf8'),
  ) as { peerDependencies: Record<string, string> };
  const [, line = ''] = /Peer dependencies: (.*?later)\.\s/.exec(
    prose('../../packages/react/README.md'),
  )!;

  it('names the versions of motion the package takes, and no later ones', () => {
    // `^14.12.0 || ^15.0.0` in words: a version from a release on, or any release of it.
    const words = peerDependencies.motion!.split(' || ').map((range) => {
      const [, major, minor] = /^\^(\d+)\.(\d+)\.0$/.exec(range)!;
      return minor === '0' ? `any ${major}` : `${major} from ${major}.${minor} on`;
    });
    expect(line).toContain(`\`motion\` ${words.join(' or ')}, and`);
  });

  it.each(['tailwindcss', 'next'])('names the lowest %s the package takes', (name) => {
    expect(line).toContain(`\`${name}\` ${minimumVersion(peerDependencies[name]!)} or later`);
  });
});

describe('the pages of the fields a form sends', () => {
  it.each([
    'date-picker',
    'time-field',
    'text-field',
    'checkbox',
    'switch',
    'radio-group',
    'slider',
    'select',
    'autocomplete',
    'list',
    'message-field',
    'phone-field',
    'pin-input',
  ])('%s says what a saved default does', (page) => {
    const source = readFileSync(resolve(process.cwd(), `content/components/${page}.tsx`), 'utf8');
    expect(source.includes('<SavedDefault')).toBe(true);
  });
});

describe('what the pages say', () => {
  it.each(STATEMENTS.map((statement) => [statement.file, statement.why, statement] as const))(
    '%s: %s',
    (file, _why, { not = [], says = [] }) => {
      const text = prose(file);
      expect({
        saysAgain: not.filter((words) => words.test(text)).map(String),
        leavesOut: says.filter((words) => !words.test(text)).map(String),
      }).toEqual({ saysAgain: [], leavesOut: [] });
    },
  );
});
