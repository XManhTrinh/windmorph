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

/** Where a part's digits start in the text written from `parts`. */
function partStart(parts: string[], separators: [string, string], index: number) {
  return parts
    .slice(0, index)
    .reduce((at, digits, before) => at + digits.length + separators[before as 0 | 1].length, 0);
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

  it('takes the digits of any script', () => {
    expect(typeAtEnd('ar-EG', '٠٥٠٣٢٠٣٠').at(-1)).toBe('05/03/2030');
    expect(typeAtEnd('fa-IR', '۲۰۳۰۰۳۰۵').at(-1)).toBe('2030/03/05');
    expect(typeAtEnd('ja-JP', '２０３００３０５').at(-1)).toBe('2030/03/05');
    expect(typeAtEnd('bn-BD', '০৫০৩২০৩০').at(-1)).toBe('05/03/2030');
    expect(edit('ar-EG', '05/3/2030', '05/٠|/2030', 'insertText')).toBe('05/0|/2030');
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
    // In the middle: only the day's digit goes, and the month keeps both of its own.
    expect(edit('en-GB', '27/11/1991', '27|11/1991', 'deleteContentBackward')).toBe('2|/11/1991');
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

  // An edit in one part leaves the others as they are: read again from the start, an emptied day
  // took the year's digits ("12//2030" became "12/20/30") and another date was stored.
  it('leaves the other parts alone when one is emptied', () => {
    expect(edit('en-US', '12/3/2030', '12/|/2030', 'deleteContentBackward')).toBe('12/|/2030');
    expect(edit('en-US', '12/31/2030', '12/|/2030', 'deleteContentBackward')).toBe('12/|/2030');
    expect(edit('en-US', '1/31/2030', '|/31/2030', 'deleteContentBackward')).toBe('|/31/2030');
    expect(edit('en-US', '12/31/2030', '12/31/|', 'deleteContentBackward')).toBe('12/31/|');
    // And typed again.
    expect(edit('en-US', '12//2030', '12/0|/2030', 'insertText')).toBe('12/0|/2030');
    expect(edit('en-US', '12/0/2030', '12/05|/2030', 'insertText')).toBe('12/05/|2030');
    expect(edit('en-US', '/31/2030', '0|/31/2030', 'insertText')).toBe('0|/31/2030');
    expect(edit('ko-KR', '2030. . 20', '2030. 1|. 20', 'insertText')).toBe('2030. 1|. 20');
  });

  it('takes no digit too many when a later part has its own', () => {
    expect(edit('en-US', '12/31/2030', '12/0|31/2030', 'insertText')).toBe('12/|31/2030');
    expect(edit('en-US', '12/31/2030', '0|12/31/2030', 'insertText')).toBe('|12/31/2030');
    expect(edit('en-US', '12/31/2030', '120|/31/2030', 'insertText')).toBe('12|/31/2030');
    // At the end of a full part, the digit goes to the next one if that has room.
    expect(edit('en-US', '12//2030', '123|//2030', 'insertText')).toBe('12/3|/2030');
    // A separator there moves on to the next part; inside a part it does nothing.
    expect(edit('en-US', '3/4/2030', '3/|/4/2030', 'insertText')).toBe('3/|4/2030');
    expect(edit('en-US', '12/31/2030', '1/|2/31/2030', 'insertText')).toBe('1|2/31/2030');
    // With nothing after it, a part's digits still flow on.
    expect(edit('en-GB', '27/', '21|7/', 'insertText')).toBe('21/|7');
  });

  it('goes back into an empty part before taking a digit of the one before it', () => {
    expect(edit('en-US', '12//2030', '12/|2030', 'deleteContentBackward')).toBe('12/|/2030');
    expect(edit('en-US', '12//2030', '12|/2030', 'deleteContentBackward')).toBe('1|//2030');
    expect(edit('en-US', '12//2030', '12|/2030', 'deleteContentForward')).toBe('12/|/2030');
  });

  /*
   * One part edited at random, in every order and with every kind of separator: the text is
   * checked after each edit against three plain strings, one a part, of which only the edited one
   * may change.
   */
  describe('an edit of one part never changes the others', () => {
    const LOCALES = [
      'en-US',
      'en-GB',
      'de-DE',
      'fr-FR',
      'nl-NL',
      'sv-SE',
      'en-CA',
      'ko-KR',
      'ja-JP',
      'cs-CZ',
      'hu-HU',
      'hr-HR',
      'bg-BG',
      'sr-RS',
      'lv-LV',
      'pt-BR',
      'ar-EG',
      'th-TH',
      'fa-IR',
      'he-IL',
    ];
    const DATES = [
      { day: '11', month: '11', year: '1111' },
      { day: '31', month: '12', year: '2030' },
      { day: '3', month: '4', year: '2030' },
      { day: '20', month: '12', year: '2012' },
    ];

    it.each(LOCALES)('%s', (locale) => {
      const { order, separators } = dateFormat(locale);
      // A small generator with a fixed seed, so a failure is the same on every run.
      let seed = 20301224;
      const random = (below: number) => {
        seed = (seed * 48271) % 2147483647;
        return seed % below;
      };
      for (const date of DATES) {
        for (const [index, part] of order.entries()) {
          for (let run = 0; run < 12; run += 1) {
            const parts = order.map((name) => date[name]);
            const width = part === 'year' ? 4 : 2;
            const write = () => parts[0]! + separators[0] + parts[1]! + separators[1] + parts[2]!;
            let text = write();
            for (let step = 0; step < 12; step += 1) {
              const digits = parts[index]!;
              const from = random(digits.length + 1);
              const to = from + random(digits.length - from + 1);
              const kind = random(4);
              const digit = String(random(10));
              const start = partStart(parts, separators, index);
              let [cutFrom, cutTo, typed, inputType] = [from, from, digit, 'insertText'];
              if (kind === 1) cutTo = to;
              if (kind === 2) [cutFrom, typed, inputType] = [from - 1, '', 'deleteContentBackward'];
              if (kind === 3) [cutTo, typed, inputType] = [from + 1, '', 'deleteContentForward'];
              // A key at the part's edge would edit the separator, or the part beside it.
              if (cutFrom < 0 || cutTo > digits.length) continue;
              const edited = digits.slice(0, cutFrom) + typed + digits.slice(cutTo);
              // At the end of a full part a digit is the next part's, if that has room.
              if (edited.length > width && from === digits.length) continue;
              if (edited.length <= width) parts[index] = edited;
              const next = text.slice(0, start + cutFrom) + typed + text.slice(start + cutTo);
              const before = text;
              const result = formatTypedDate(
                { previous: before, next, caret: start + cutFrom + typed.length, inputType },
                order,
                separators,
              );
              text = result.text;
              const note = `${before} → ${next} (${inputType} at ${start + cutFrom})`;
              expect(text, note).toBe(write());
              // The caret stays in the part, or goes to the next one once this one is full.
              const partFrom = partStart(parts, separators, index);
              expect(result.caret, note).toBeGreaterThanOrEqual(partFrom);
              expect(result.caret, note).toBeLessThanOrEqual(
                index < 2 ? partStart(parts, separators, index + 1) : text.length,
              );
            }
          }
        }
      }
    });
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

  it('is empty for text the field didn’t format so, and while an earlier part is empty', () => {
    expect(rest('en-US', '1990-05')).toBe('');
    expect(rest('en-US', '12//2030')).toBe('');
    expect(rest('en-US', '/31/20')).toBe('');
  });
});
