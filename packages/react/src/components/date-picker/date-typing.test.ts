import { describe, expect, it } from 'vitest';
import { dateFormat } from './date-format';
import { formatTypedDate, hintParts, remainingHint } from './date-typing';

/** Types `keys` one by one at the end, as a keypad does, and returns each step's text. */
function typeAtEnd(locale: string, keys: string, order?: Parameters<typeof dateFormat>[1]) {
  const format = dateFormat(locale, order);
  let text = '';
  const steps: string[] = [];
  for (const key of keys) {
    const next = text + key;
    text = formatTypedDate(
      { previous: text, next, caret: next.length, inputType: 'insertText' },
      format.order,
      format.separators,
    ).text;
    steps.push(text);
  }
  return steps;
}

/** One edit: `marked` has the caret at `|` after the browser's edit. */
function edit(locale: string, previous: string, marked: string, inputType: string) {
  const format = dateFormat(locale);
  const caret = marked.indexOf('|');
  const result = formatTypedDate(
    { previous, next: marked.replace('|', ''), caret, inputType },
    format.order,
    format.separators,
  );
  return result.text.slice(0, result.caret) + '|' + result.text.slice(result.caret);
}

describe('dateFormat separators', () => {
  it.each([
    ['en-US', ['/', '/']],
    ['de-DE', ['.', '.']],
    ['nl-NL', ['-', '-']],
    ['ko-KR', ['. ', '. ']],
    ['ja-JP', ['/', '/']],
  ])('%s writes %j between the parts', (locale, separators) => {
    expect(dateFormat(locale).separators).toEqual(separators);
  });
});

describe('formatTypedDate', () => {
  it('adds the separator after the day and the month, in the locale’s order', () => {
    expect(typeAtEnd('en-GB', '27111991')).toEqual([
      '2',
      '27/',
      '27/1',
      '27/11/',
      '27/11/1',
      '27/11/19',
      '27/11/199',
      '27/11/1991',
    ]);
    expect(typeAtEnd('de-DE', '27111991').at(-1)).toBe('27.11.1991');
    expect(typeAtEnd('en-US', '11271991').at(-1)).toBe('11/27/1991');
    expect(typeAtEnd('ja-JP', '19911127')).toEqual([
      '1',
      '19',
      '199',
      '1991/',
      '1991/1',
      '1991/11/',
      '1991/11/2',
      '1991/11/27',
    ]);
    expect(typeAtEnd('ko-KR', '19911127').at(-1)).toBe('1991. 11. 27');
    expect(typeAtEnd('fr-FR', '11271991', 'month-day-year').at(-1)).toBe('11/27/1991');
  });

  it('takes four digits of year and no more', () => {
    expect(typeAtEnd('en-GB', '271119912').at(-1)).toBe('27/11/1991');
    expect(typeAtEnd('en-GB', '271191').at(-1)).toBe('27/11/91');
  });

  it('ends a part at a typed separator, whichever the keypad has', () => {
    for (const separator of ['/', '.', ',', '-', ' ']) {
      expect(typeAtEnd('en-GB', `3${separator}4${separator}2030`).at(-1)).toBe('3/4/2030');
    }
    // One typed after a separator the field added is taken in.
    expect(typeAtEnd('en-GB', '27/11.1991').at(-1)).toBe('27/11/1991');
    expect(typeAtEnd('ko-KR', '2030. 1. 2').at(-1)).toBe('2030. 1. 2');
  });

  it('drops letters', () => {
    expect(typeAtEnd('en-GB', '2a7').at(-1)).toBe('27/');
  });

  it('formats a pasted date as a whole', () => {
    const format = dateFormat('en-GB');
    const paste = (text: string) =>
      formatTypedDate(
        { previous: '', next: text, caret: text.length, inputType: 'insertFromPaste' },
        format.order,
        format.separators,
      ).text;
    expect(paste('27111991')).toBe('27/11/1991');
    expect(paste('27.11.1991')).toBe('27/11/1991');
    expect(paste(' 27 - 11 - 1991 ')).toBe('27/11/1991');
  });

  it('goes back over a separator: Backspace deletes it and the digit before it', () => {
    expect(edit('en-GB', '27/', '27|', 'deleteContentBackward')).toBe('2|');
    expect(edit('en-GB', '27/11/', '27/11|', 'deleteContentBackward')).toBe('27/1|');
    // Deleting a digit never adds a separator back.
    expect(edit('en-GB', '27/1', '27/|', 'deleteContentBackward')).toBe('27/|');
    expect(edit('en-GB', '27', '2|', 'deleteContentBackward')).toBe('2|');
    // In the middle.
    expect(edit('en-GB', '27/11/1991', '27|11/1991', 'deleteContentBackward')).toBe('2|1/1/1991');
    // A two-character separator goes in one press.
    expect(edit('ko-KR', '2030. ', '2030.|', 'deleteContentBackward')).toBe('203|');
  });

  it('goes forward over a separator with Delete', () => {
    expect(edit('en-GB', '27/11/1991', '27|11/1991', 'deleteContentForward')).toBe('27|/1/1991');
  });

  it('keeps the caret in place when a middle part is corrected', () => {
    // The month selected and typed over: the caret stays in the month.
    expect(edit('en-GB', '27/11/1991', '27/1|/1991', 'insertText')).toBe('27/1|/1991');
    expect(edit('en-GB', '27/1/1991', '27/12|/1991', 'insertText')).toBe('27/12/|1991');
    // A digit deleted inside the year.
    expect(edit('en-GB', '27/11/1991', '27/11/1|91', 'deleteContentBackward')).toBe('27/11/1|91');
    // The day's first digit replaced.
    expect(edit('en-GB', '27/11/1991', '1|7/11/1991', 'insertText')).toBe('1|7/11/1991');
  });

  it('leaves a YYYY-MM-DD date as typed in a day- or month-first field', () => {
    expect(typeAtEnd('en-US', '1990-05-17').at(-1)).toBe('1990-05-17');
    expect(typeAtEnd('de-DE', '1990-05-17').at(-1)).toBe('1990-05-17');
    // Four digits that can be a month and a day keep their separators.
    expect(typeAtEnd('en-US', '1231-').at(-1)).toBe('12/31/');
  });
});

describe('remainingHint', () => {
  const rest = (locale: string, text: string, hint = dateFormat(locale).hint) => {
    const format = dateFormat(locale);
    return remainingHint(text, format.order, format.separators, hintParts(hint));
  };

  it('is the rest of the format after the typed digits', () => {
    expect(rest('en-GB', '')).toBe('');
    expect(rest('en-GB', '2')).toBe('D/MM/YYYY');
    expect(rest('en-GB', '27/')).toBe('MM/YYYY');
    expect(rest('en-GB', '27/1')).toBe('M/YYYY');
    expect(rest('en-GB', '27/11/19')).toBe('YY');
    expect(rest('en-GB', '27/11/1991')).toBe('');
    expect(rest('en-GB', '3/')).toBe('MM/YYYY');
    expect(rest('de-DE', '27.')).toBe('MM.YYYY');
    expect(rest('ko-KR', '2030. ')).toBe('MM. DD.');
  });

  it('uses the app’s own hint', () => {
    expect(rest('fr-FR', '27/', 'JJ/MM/AAAA')).toBe('MM/AAAA');
    expect(rest('fr-FR', '27/', 'jour, mois, année')).toBe('mois, année');
    // A hint not shaped as three parts (an example date) shows nothing.
    expect(rest('fr-FR', '27/', 'ex. 31/12/2030')).toBe('');
  });

  it('is empty for text the field didn’t format so', () => {
    expect(rest('en-US', '1990-05')).toBe('');
  });
});
