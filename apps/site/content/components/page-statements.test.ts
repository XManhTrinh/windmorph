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
    says: [/wait for a typed date the field refuses/],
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
    says: [/Tested in Chromium, the engine of Chrome and Edge/],
    why: 'the tests run in Chromium at every version, and in part in the other two engines',
  })),
  {
    file: 'app/(docs)/charts/page.tsx',
    // Only the version the charts arrived in is typed: the rest come from the installed package.
    not: [/describes \d/, /needs @windmorph\/react \d/, /motion \d/],
    says: [/spec: '2021'/],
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
      /top bar, the middle, the foot/,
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

  it.each(['motion', 'tailwindcss', 'next'])('names the lowest %s the package takes', (name) => {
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
