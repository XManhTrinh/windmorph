import { CalendarDate } from '@internationalized/date';
import { describe, expect, it } from 'vitest';
import { dateFormat, parseDate, withoutSuffix } from './date-format';
import { formatTypedDate, hintParts, remainingHint } from './date-typing';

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

/** Types `keys` one by one at the end, as a keypad does, and returns each step's text. */
function typeAtEnd(locale: string, keys: string, order?: Parameters<typeof dateFormat>[1]) {
  const format = dateFormat(locale, order);
  let text = '';
  let digitsAlone = false;
  const steps: string[] = [];
  for (const key of keys) {
    const next = text + key;
    ({ text, digitsAlone } = formatTypedDate(
      { previous: text, next, caret: next.length, inputType: 'insertText', digitsAlone },
      format.order,
      format.separators,
    ));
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

  it('drops a typed letter', () => {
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

  /** A text pasted into an empty field, or over all of what it held. */
  const paste = (locale: string, text: string, previous = '') => {
    const { order, separators, suffix } = dateFormat(locale);
    return formatTypedDate(
      { previous, next: text, caret: text.length, inputType: 'insertFromPaste' },
      order,
      separators,
      suffix,
    ).text;
  };

  // Formatted, "Mar 5, 2026" was "5/20/26", the 20th of May, and "11/1991" the 19th of November.
  it('leaves a paste it can’t read part by part as it is', () => {
    for (const [locale, text] of [
      ['en-US', 'Mar 5, 2026'],
      ['en-GB', '5 Mar 2026'],
      ['fr-FR', '5 août 2026'],
      ['en-US', '11/1991'],
      ['en-US', '3/5/26 10:30'],
      ['ja-JP', '27/11/1991'],
    ] as const) {
      expect(paste(locale, text)).toBe(text);
      expect(paste(locale, text, '12/31/2030')).toBe(text);
    }
    expect(edit('en-US', '12/', '12/5 Mar 2026|', 'insertFromPaste')).toBe('12/5 Mar 2026|');
  });

  // The digits the two texts start with were left out of what was judged: 2010-11-12 pasted over
  // 20/12/2005 was "20/10/1112", stored as a date of the year 1112.
  it('judges a paste over a date by itself, however much of that date it starts with', () => {
    for (const [locale, text, previous] of [
      ['en-GB', '2010-11-12', '20/12/2005'],
      ['en-GB', '2030-03-05', '20/12/2005'],
      ['en-US', '03/2030', '03/10/2030'],
      ['ja-JP', '20/12/2005', '2005/12/20'],
    ] as const) {
      expect(paste(locale, text, previous)).toBe(text);
    }
    expect(paste('en-GB', '20/11/2010', '20/12/2005')).toBe('20/11/2010');
    // Over one part (a double-click selects a number), or none: a whole date isn't cut to fit.
    expect(edit('en-GB', '05/03/2030', '27/11/1991|/03/2030', 'insertFromPaste')).toBe(
      '27/11/1991|/03/2030',
    );
    expect(edit('en-GB', '05/03/2030', '05/03/203027111991|', 'insertFromPaste')).toBe(
      '05/03/203027111991|',
    );
    expect(edit('en-GB', '05/03/2030', '27|/03/2030', 'insertFromPaste')).toBe('27/|03/2030');
  });

  it('leaves it alone as it’s edited too, until only digits are left', () => {
    expect(edit('en-US', 'Mar 5, 2026', 'Mar 5, 202|', 'deleteContentBackward')).toBe(
      'Mar 5, 202|',
    );
    expect(edit('en-US', 'Mar 5, 202', 'Mar 5, 2026|', 'insertText')).toBe('Mar 5, 2026|');
    expect(edit('en-US', 'Mar 5, 2026', '|5, 2026', 'deleteContentBackward')).toBe('|5, 2026');
    expect(edit('en-US', '5, 2026', '3/|5, 2026', 'insertText')).toBe('3/|5, 2026');
    expect(edit('en-US', '1990-', '1990|', 'deleteContentBackward')).toBe('19/90|');
    // Typed over, it starts again.
    expect(edit('en-US', 'Mar 5, 2026', '3|', 'insertText')).toBe('3|');
  });

  it('takes a paste of what the field itself writes, words and all', () => {
    for (const locale of ['bg-BG', 'mk-MK', 'hr-HR', 'ko-KR', 'lt-LT', 'ar-EG']) {
      const { format, order } = dateFormat(locale);
      const date = new CalendarDate(2030, 3, 5);
      expect(parseDate(paste(locale, format(date)), order)).toEqual(date);
    }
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

  // The years 2001 to 2012 can be a day and a month: 2012-05-17 was the 20th of December 517.
  it('reads a year-first date in every field, pasted or typed, whatever separates it', () => {
    const date = new CalendarDate(2012, 5, 17);
    for (const locale of ['en-US', 'en-GB', 'de-DE', 'nl-NL', 'fr-FR', 'hr-HR', 'ja-JP', 'ko-KR']) {
      const { order } = dateFormat(locale);
      for (const text of ['2012-05-17', '2012/05/17', '2012.05.17', '2012-5-17', '2012. 5. 17']) {
        expect(parseDate(paste(locale, text), order), `${locale} ${text}`).toEqual(date);
        expect(parseDate(typeAtEnd(locale, text).at(-1)!, order), `${locale} ${text}`).toEqual(
          date,
        );
      }
    }
    for (const [locale, order] of [
      ['nl-NL', undefined],
      ['sv-SE', 'day-month-year'],
      ['en-CA', 'month-day-year'],
    ] as const) {
      expect(typeAtEnd(locale, '1990-05-17', order).at(-1)).toBe('1990-05-17');
    }
  });

  // The day was full after the year's first two digits: 27/11/1991 was the 19th of November 2027.
  it('leaves a date typed with its year last in a year-first field as typed', () => {
    expect(typeAtEnd('en-CA', '27/11/1991').at(-1)).toBe('27-11-1991');
    expect(typeAtEnd('ja-JP', '27.11.1991').at(-1)).toBe('27/11/1991');
    expect(typeAtEnd('sv-SE', '05-03-2030').at(-1)).toBe('05-03-2030');
    expect(typeAtEnd('ko-KR', '5.3.2030').at(-1)).toBe('5. 3. 2030');
    expect(parseDate('27-11-1991', dateFormat('en-CA').order)).toBe(null);
    // A year with its four digits first is the field's own: a digit too many is dropped.
    expect(typeAtEnd('ja-JP', '1991/11/271').at(-1)).toBe('1991/11/27');
  });

  // The person's own separators: "2711/1991" was their two numbers run together.
  it('keeps a day and a month typed in the other order apart', () => {
    expect(typeAtEnd('en-US', '27/11/1991').at(-1)).toBe('27/11/1991');
    expect(typeAtEnd('en-GB', '12/31/2030').at(-1)).toBe('12/31/2030');
    expect(typeAtEnd('en-US', '1931-11-27').at(-1)).toBe('1931-11-27');
  });

  it('writes eight digits alone year first when only so their year is one people mean', () => {
    expect(typeAtEnd('en-GB', '20101112').slice(-2)).toEqual(['20/10/111', '2010-11-12']);
    expect(typeAtEnd('en-US', '19991231').at(-1)).toBe('1999-12-31');
    expect(paste('de-DE', '20101112')).toBe('2010-11-12');
    expect(paste('de-DE', '20101112', '20.10.2005')).toBe('2010-11-12');
    // Both the 20th of October 2012 and no year-first date.
    expect(typeAtEnd('en-GB', '20102012').at(-1)).toBe('20/10/2012');
    // The person's own separators say what the digits are.
    expect(typeAtEnd('en-GB', '20/10/1112').at(-1)).toBe('20/10/1112');
    // Within the years an app asks for, the field's own order is the one to read.
    const { order, separators } = dateFormat('en-GB');
    const typed = { previous: '', next: '20101112', caret: 8, inputType: 'insertFromPaste' };
    expect(formatTypedDate(typed, order, separators, '', [1000, 2100]).text).toBe('20/10/1112');
  });

  // An input method gives a few digits at a time, after what is there: as good as typed.
  it('lets digits that come together flow on into the next parts, as typed ones do', () => {
    expect(edit('ja-JP', '1991/', '1991/1127|', 'insertText')).toBe('1991/11/27|');
    expect(edit('en-US', '12/', '12/052030|', 'insertText')).toBe('12/05/2030|');
    // Pasted, they are judged with the text there is.
    expect(edit('en-US', '12/', '12/2030|', 'insertFromPaste')).toBe('12/2030|');
  });

  it('corrects the year of a date typed as digits alone, and never turns it round', () => {
    const { order, separators } = dateFormat('en-GB');
    let text = '';
    let digitsAlone = false;
    for (const key of [...'20102012', '<', '<', '<', '<', ...'1112']) {
      const next = key === '<' ? text.slice(0, -1) : text + key;
      const inputType = key === '<' ? 'deleteContentBackward' : 'insertText';
      ({ text, digitsAlone } = formatTypedDate(
        { previous: text, next, caret: next.length, inputType, digitsAlone },
        order,
        separators,
      ));
    }
    expect(text).toBe('20/10/1112');
  });

  // Dropped as letters, the marks left "2030年1月12日" as the 2nd of November.
  // Croatian ends its dates with the dot it also writes after the day: "1. 12. 1990.".
  it.each([['hr-HR'], ['bs-BA'], ['sr-RS'], ['sr-Latn-RS'], ['hu-HU', 'day-month-year']] as const)(
    'keeps the dot a keyboard gives with a one-digit day (%s)',
    (locale, wanted?: 'day-month-year') => {
      const { order, separators, suffix } = dateFormat(locale, wanted);
      for (const pieces of [
        ['1.', '12.', '1990'],
        ['1.', '1', '2.', '1990.'],
        ['1.', ' 3.', ' 1990'],
      ]) {
        let text = '';
        for (const piece of pieces) {
          const next = text + piece;
          ({ text } = formatTypedDate(
            { previous: text, next, caret: next.length },
            order,
            separators,
            suffix,
          ));
        }
        const month = pieces[1] === ' 3.' ? 3 : 12;
        expect(parseDate(withoutSuffix(text, suffix), order), pieces.join()).toEqual(
          new CalendarDate(1990, month, 1),
        );
      }
    },
  );

  it('takes the marks after a date’s numbers as separators', () => {
    expect(typeAtEnd('ja-JP', '2030年1月12日').at(-1)).toBe('2030/1/12');
    expect(paste('ja-JP', '2030年1月12日')).toBe('2030/1/12');
    expect(typeAtEnd('ko-KR', '2030년 1월 12일').at(-1)).toBe('2030. 1. 12');
    expect(typeAtEnd('en-GB', '2012年1月12日').at(-1)).toBe('2012年1月12日');
    // A month and a day say so themselves: no year and month.
    expect(paste('ja-JP', '12月5日')).toBe('12月5日');
  });

  // 1805-11-27 was the 18th of May 1127.
  it('leaves a year-first date as typed when its year is not one the field asks for', () => {
    expect(typeAtEnd('en-GB', '1805-11-27').at(-1)).toBe('18/05/11-27');
    const { order, separators } = dateFormat('en-GB');
    const edit = { previous: '18/05/11-', next: '18/05/11-2', caret: 10, inputType: 'insertText' };
    expect(formatTypedDate(edit, order, separators, '', [1800, 2100]).text).toBe('1805-11-2');
  });

  it('waits for the third part when the year’s digits can be a day and a month', () => {
    expect(typeAtEnd('en-GB', '2012-05-17')).toEqual([
      '2',
      '20/',
      '20/1',
      '20/12/',
      '20/12/',
      '20/12/0',
      '20/12/05',
      '20/12/05-',
      '2012-05-1',
      '2012-05-17',
    ]);
    // A short year with the full stop some locales end a date with is still the 20th of December.
    expect(typeAtEnd('hr-HR', '20.12.05.').at(-1)).toBe('20. 12. 05.');
    expect(edit('en-GB', '20/12/05-', '20/12/05|', 'deleteContentBackward')).toBe('20/12/05|');
    // Not a year people type first, nor one typed over the third part.
    expect(typeAtEnd('en-GB', '31/12/20.30').at(-1)).toBe('31/12/2030');
    expect(edit('en-GB', '20/12/05', '20/12/-|', 'insertText')).toBe('20/12/|');
  });
});

/*
 * The rule above all others: a typed or pasted date is what the person sees, or it's refused,
 * never another date. Whole dates are written in every order, with every separator and with none,
 * into fields of every order, and what the field reads is checked against the numbers as they were
 * written: in the writer's order, or in the field's own, which its format hint asks for.
 */
describe('a typed or pasted date is the one written, or refused', () => {
  type Order = ReturnType<typeof dateFormat>['order'];
  const ORDERS: Order[] = [
    ['day', 'month', 'year'],
    ['month', 'day', 'year'],
    ['year', 'month', 'day'],
  ];
  const DATES = (
    [
      [2010, 11, 12],
      [2012, 5, 17],
      [2012, 12, 12],
      [1991, 11, 27],
      [2030, 3, 5],
      [1912, 10, 9],
      [2020, 10, 20],
      [1805, 11, 27],
    ] as const
  ).map(([year, month, day]) => new CalendarDate(year, month, day));
  /** Dates a field may already hold: some start with the digits of the ones written. */
  const HELD = [new CalendarDate(2005, 12, 20), new CalendarDate(2030, 3, 10)];
  const inRange = (year: number) => year >= 1900 && year <= 2100;

  /** The date three numbers make in an order, read apart from the field's own code. */
  function asWritten(numbers: string[], order: Order) {
    const part = (name: Order[number]) => numbers[order.indexOf(name)] ?? '';
    if (numbers.length !== 3 || part('day').length > 2 || part('month').length > 2) return null;
    if (![2, 4].includes(part('year').length)) return null;
    const short = part('year').length === 2;
    const year = Number(part('year')) + (short ? (Number(part('year')) > 45 ? 1900 : 2000) : 0);
    const date = new Date(Date.UTC(year, Number(part('month')) - 1, Number(part('day'))));
    if (year < 1000 || date.getUTCMonth() !== Number(part('month')) - 1) return null;
    return date.getUTCDate() === Number(part('day')) ? date.toISOString().slice(0, 10) : null;
  }

  interface Writing {
    text: string;
    /** Its numbers, in the order they come. */
    numbers: string[];
    order: Order;
    date: CalendarDate;
    /** With two digits of its year. */
    short: boolean;
  }

  /** Every way `date` is written. */
  function* writings(date: CalendarDate): Generator<Writing> {
    for (const order of ORDERS) {
      for (const padded of [true, false]) {
        for (const short of [false, true]) {
          const numbers = order.map((name) => {
            if (name === 'year') return String(date.year).slice(short ? 2 : 0);
            return String(date[name]).padStart(padded ? 2 : 1, '0');
          });
          for (const separator of ['/', '-', '.', ' ', '. ', ', ']) {
            yield { text: numbers.join(separator), numbers, order, date, short };
          }
          if (padded) yield { text: numbers.join(''), numbers, order, date, short };
          if (order[0] === 'year' && !short) {
            const [year, month, day] = numbers;
            yield { text: `${year}年${month}月${day}日`, numbers, order, date, short };
            yield { text: `${year}년 ${month}월 ${day}일`, numbers, order, date, short };
          }
        }
      }
    }
  }

  /** The dates a text may be read as: its numbers in the writer's order, or the field's. */
  function readings({ text, numbers, order }: Writing, own: Order) {
    const meant = asWritten(numbers, order);
    if (!/^\d{8}$/.test(text)) return [meant, asWritten(numbers, own)];
    let at = 0;
    const cut = own.map((name) => text.slice(at, (at += name === 'year' ? 4 : 2)));
    // Digits alone in the field's own order, unless that gives a year nobody means.
    const plausible =
      inRange(Number(cut[own.indexOf('year')])) || !inRange(Number(meant?.slice(0, 4)));
    return [meant, plausible ? asWritten(cut, own) : null];
  }

  /** Whether the field has to read it: a whole year, in the field's own order or year first. */
  const isPlain = ({ order, short, date }: Writing, own: Order) =>
    !short && (order.join() === own.join() || (order[0] === 'year' && inRange(date.year)));

  const numbersOf = (text: string) => text.match(/\d+/g) ?? [];

  /** How it goes in: at once, a key at a time, or a few digits at a time (an input method's). */
  const WAYS = ['pasted', 'typed', 'composed'] as const;
  type Way = (typeof WAYS)[number];
  const EDITS: Record<Way, { pieces: RegExp; inputType: string | undefined }> = {
    pasted: { pieces: /[^]+/g, inputType: 'insertFromPaste' },
    typed: { pieces: /[^]/g, inputType: 'insertText' },
    composed: { pieces: /\d{1,4}|\D/g, inputType: undefined },
  };

  /** Puts `written` into a field over `from` to `to` of `text`, and returns the text it leaves. */
  function put(
    { order, separators, suffix }: ReturnType<typeof dateFormat>,
    [text, from, to]: [string, number, number],
    written: string,
    way: Way,
  ) {
    let digitsAlone = false;
    const { pieces, inputType } = EDITS[way];
    for (const piece of written.match(pieces)!) {
      const result = formatTypedDate(
        {
          previous: text,
          next: text.slice(0, from) + piece + text.slice(to),
          caret: from + piece.length,
          inputType,
          digitsAlone,
        },
        order,
        separators,
        suffix,
      );
      ({ text, digitsAlone } = result);
      from = to = result.caret;
    }
    return text;
  }

  /**
   * Whether typing over `from` to `to` of a held date left what it had to: every digit there was
   * and every one typed, or the parts outside as they were, and in the ones typed over only digits
   * typed, next to each other.
   */
  function leavesTheRest(
    text: string,
    [held, from, to]: [string, number, number],
    written: string,
  ) {
    const parts = numbersOf(text);
    const all = held.slice(0, from) + written + held.slice(to);
    if (parts.join('') === numbersOf(all).join('')) return true;
    const before = [...held.matchAll(/\d+/g)];
    return before.every(({ 0: digits, index }, part) => {
      const end = index + digits.length;
      if (from >= end || to <= index) return parts[part] === digits;
      // A part selected to its middle keeps the rest of its digits too.
      if (from > index || to < end) return true;
      return written.replace(/\D/g, '').includes(parts[part] ?? '');
    });
  }

  // Each way a field writes a date once: many locales share theirs.
  const FORMATS = new Map(
    [...LOCALES, 'ar', 'eu-ES', 'mn-MN', 'mk-MK', 'sk-SK', 'lt-LT', 'fr-CA', 'my-MM'].flatMap(
      (locale) =>
        (['day-month-year', 'month-day-year', 'year-month-day'] as const).map((order) => {
          const format = dateFormat(locale, order);
          return [format.format(HELD[0]!), format] as const;
        }),
    ),
  );

  it.each([...FORMATS])('in a field that writes %s', (_, format) => {
    const wrong: string[] = [];
    const read = (text: string) =>
      parseDate(withoutSuffix(text, format.suffix), format.order, 2026)?.toString() ?? null;
    for (const written of DATES.flatMap((date) => [...writings(date)])) {
      const dates = readings(written, format.order);
      for (const way of WAYS) {
        const check = (
          field: [string, number, number],
          isRight: (stored: string | null, text: string) => boolean,
        ) => {
          const text = put(format, field, written.text, way);
          const stored = read(text);
          if (isRight(stored, text)) return;
          const [held, from, to] = field;
          wrong.push(
            `${way} "${written.text}" over "${held.slice(from, to)}" of "${held}": "${text}", ${stored}`,
          );
        };
        const required = isPlain(written, format.order);
        for (const held of ['', ...HELD.map(format.format)]) {
          check([held, 0, held.length], (stored) =>
            stored === null ? !required : dates.includes(stored),
          );
        }
        // Over a part of a date, or none of it, what the whole text then says is seen too.
        const held = format.format(HELD[0]!);
        const second = /\d+\D+/.exec(held)![0].length;
        for (const [from, to] of [
          [0, 2],
          [second, second + 2],
          [second, held.length],
          [held.length, held.length],
          [0, 0],
          [0, second],
        ] as const) {
          const field: [string, number, number] = [held, from, to];
          check(field, (stored, text) => {
            if (stored === null || dates.includes(stored)) return true;
            // Pasted, that is the text as the browser makes it; typed, the field may turn away a
            // digit too many, and has to leave the parts that aren't typed over as they were.
            const spliced = held.slice(0, from) + written.text + held.slice(to);
            const seen = numbersOf(withoutSuffix(way === 'pasted' ? spliced : text, format.suffix));
            const says = [asWritten(seen, format.order), asWritten(seen, ORDERS[2]!)];
            return (
              says.includes(stored) &&
              (way === 'pasted' || leavesTheRest(text, field, written.text))
            );
          });
        }
      }
    }
    expect(wrong.slice(0, 12), `${wrong.length} wrong`).toEqual([]);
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
