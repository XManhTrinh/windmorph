import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * The examples are the code people copy, so they hold to what an app can rely on: public names,
 * and controls that do something when pressed.
 */
const examples = globSync('examples/**/*.tsx').map((file) => ({
  file,
  source: readFileSync(file, 'utf8'),
}));

/** The files whose source has a match, with the match. */
const matches = (pattern: RegExp) =>
  examples.flatMap(({ file, source }) =>
    [...source.matchAll(pattern)].map(([match]) => `${file}: ${match}`),
  );

describe('the examples', () => {
  it('are found', () => {
    expect(examples.length).toBeGreaterThan(100);
  });

  it('read no private variable, which may change in any release', () => {
    expect(matches(/--_(?:md|wm|m3)-[\w-]+/g)).toEqual([]);
  });

  it('show what the playground leaves to them', () => {
    // The playground's descriptor says so in its reason for having no control.
    const example = examples.find(({ file }) => file === 'examples/date-picker/date-field.tsx');
    expect(example?.source).toMatch(/\bdateOrder=/);
  });

  it('give every control of their own on a video player something to do', () => {
    // A press, a choice or a panel to open.
    // An icon is an element inside the tag, so the tag ends at the first `/>` that isn't its.
    const controls = matches(/<VideoPlayerControl\b(?:[^<]|<\w+ \/>)*?\/>/g);
    expect(controls.length).toBeGreaterThan(0);
    expect(
      controls.filter((tag) => !/\s(?:on(?:Press|SelectedChange)=|panel[=\s/])/.test(tag)),
    ).toEqual([]);
  });
});
