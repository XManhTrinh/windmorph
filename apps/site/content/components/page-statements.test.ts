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
