// @vitest-environment node
import { CalendarDate } from '@internationalized/date';
import { describe, expect, it } from 'vitest';
import { dateFormat, parseDate, withoutSuffix } from './date-format';

describe('dateFormat', () => {
  it('follows the locale: order, hint and output', () => {
    const us = dateFormat('en-US');
    expect(us.order).toEqual(['month', 'day', 'year']);
    expect(us.hint).toBe('MM/DD/YYYY');
    expect(us.format(new CalendarDate(2030, 3, 4))).toBe('03/04/2030');
    expect(dateFormat('en-GB').hint).toBe('DD/MM/YYYY');
    expect(dateFormat('de-DE').hint).toBe('DD.MM.YYYY');
    expect(dateFormat('ja-JP').order).toEqual(['year', 'month', 'day']);
  });

  it('writes Gregorian dates in Latin digits whatever the locale', () => {
    expect(dateFormat('ar-EG').format(new CalendarDate(2030, 3, 4))).toMatch(/04.*03.*2030/);
    expect(dateFormat('th-TH').format(new CalendarDate(2030, 3, 4))).toContain('2030');
  });
});

// Every locale's numbers, separators and order: what a committed date is written as must be read
// back as the same date, and laid out as it's written in the left-to-right text box.
describe('what dateFormat writes', () => {
  const LOCALES = [
    ...['en-US', 'en-GB', 'en-CA', 'en-IN', 'de-DE', 'fr-FR', 'fr-CA', 'nl-NL', 'sv-SE', 'da-DK'],
    ...['fi-FI', 'cs-CZ', 'hu-HU', 'hr-HR', 'bg-BG', 'mk-MK', 'sr-RS', 'lv-LV', 'lt-LT', 'pt-BR'],
    ...['ar', 'ar-EG', 'ar-SA', 'ar-AE', 'ar-MA', 'fa-IR', 'ur-PK', 'ps-AF', 'he-IL', 'th-TH'],
    ...['ja-JP', 'ko-KR', 'zh-CN', 'zh-TW', 'hi-IN', 'bn-BD', 'mr-IN', 'my-MM', 'eu-ES', 'mn-MN'],
  ];

  it.each(LOCALES)('%s: no direction marks, and read back as the same date', (locale) => {
    const { format, order, suffix } = dateFormat(locale);
    for (const date of [new CalendarDate(2030, 3, 5), new CalendarDate(1999, 12, 31)]) {
      expect(format(date)).not.toMatch(/[\u{200e}\u{200f}\u{61c}]/u);
      expect(parseDate(withoutSuffix(format(date), suffix), order)).toEqual(date);
    }
  });
});

// Kyrgyz writes the year, the day and the month, which reads as another date everywhere else.
it('writes a date with its year first as year, month, day, whatever the language', () => {
  expect(dateFormat('ky-KG').hint).toBe('YYYY-MM-DD');
  const letters = [...'abcdefghijklmnopqrstuvwxyz'];
  const languages = letters.flatMap((first) => letters.map((second) => first + second));
  for (const language of Intl.DateTimeFormat.supportedLocalesOf(languages)) {
    const { format, order, suffix } = dateFormat(language);
    for (const date of [new CalendarDate(2030, 3, 5), new CalendarDate(1990, 5, 27)]) {
      expect(parseDate(withoutSuffix(format(date), suffix), order), language).toEqual(date);
    }
  }
});

it('writes an early year as it is, not as one of the 1900s', () => {
  expect(dateFormat('en-US').format(new CalendarDate(95, 3, 14))).toBe('03/14/95');
  expect(dateFormat('en-US').format(new CalendarDate(517, 12, 20))).toBe('12/20/517');
});

describe('dateFormat with an order of its own', () => {
  const march4 = new CalendarDate(2030, 3, 4);
  it('reorders the parts and keeps the locale’s separators', () => {
    expect(dateFormat('fr-FR', 'month-day-year').hint).toBe('MM/DD/YYYY');
    expect(dateFormat('fr-FR', 'month-day-year').format(march4)).toBe('03/04/2030');
    expect(dateFormat('fr-FR', 'month-day-year').order).toEqual(['month', 'day', 'year']);
    expect(dateFormat('de-DE', 'year-month-day').hint).toBe('YYYY.MM.DD');
    expect(dateFormat('de-DE', 'year-month-day').format(march4)).toBe('2030.03.04');
    expect(dateFormat('en-US', 'day-month-year').hint).toBe('DD/MM/YYYY');
    expect(dateFormat('en-US', 'day-month-year').format(march4)).toBe('04/03/2030');
    expect(dateFormat('ja-JP', 'day-month-year').format(march4)).toBe('04/03/2030');
  });

  it('is the locale’s own format for the locale’s own order', () => {
    expect(dateFormat('fr-FR', 'day-month-year')).toEqual({
      ...dateFormat('fr-FR'),
      format: expect.any(Function),
    });
    expect(dateFormat('fr-FR', 'day-month-year').format(march4)).toBe(
      dateFormat('fr-FR').format(march4),
    );
  });

  it('reads typed text in the order', () => {
    const order = dateFormat('fr-FR', 'month-day-year').order;
    expect(parseDate('03/04/2030', order)).toEqual(march4);
    expect(parseDate('03042030', order)).toEqual(march4);
    // A YYYY-MM-DD date in every order.
    expect(parseDate('2030-03-04', dateFormat('fr-FR', 'day-month-year').order)).toEqual(march4);
  });
});

describe('parseDate', () => {
  const order = dateFormat('en-US').order;
  const march14 = new CalendarDate(2030, 3, 14);

  it('accepts dashes, spaces, slashes, dots and missing leading zeros', () => {
    for (const text of [
      '03/14/2030',
      '3/14/2030',
      '3-14-2030',
      '3 14 2030',
      '3.14.2030',
      ' 03 - 14 - 2030 ',
    ]) {
      expect(parseDate(text, order)).toEqual(march14);
    }
  });

  it('reads eight digits with no separators and a two-digit year', () => {
    expect(parseDate('03142030', order)).toEqual(march14);
    expect(parseDate('3/14/30', order, 2026)).toEqual(march14);
    expect(parseDate('3/14/99', order, 2026)).toEqual(new CalendarDate(1999, 3, 14));
  });

  it('follows the locale order', () => {
    expect(parseDate('14.3.2030', dateFormat('de-DE').order)).toEqual(march14);
    expect(parseDate('2030/3/14', dateFormat('ja-JP').order)).toEqual(march14);
  });

  it('reads a YYYY-MM-DD date (what autofill writes) in every locale', () => {
    for (const locale of ['en-US', 'en-GB', 'de-DE', 'ja-JP']) {
      expect(parseDate('2030-03-14', dateFormat(locale).order)).toEqual(march14);
      expect(parseDate(' 2030-3-14 ', dateFormat(locale).order)).toEqual(march14);
    }
    expect(parseDate('2027-02-29', order)).toBe(null);
    expect(parseDate('2030-13-01', order)).toBe(null);
    expect(parseDate('2030-04-31', order)).toBe(null);
  });

  it('reads the digits of any script', () => {
    expect(parseDate('٠٣/١٤/٢٠٣٠', order)).toEqual(march14);
    expect(parseDate('２０３０-０３-１４', order)).toEqual(march14);
  });

  it('turns away text that is not a real date', () => {
    for (const text of ['', '3/14', '13/14/2030', '2/30/2030', '3/14/203', '003/14/2030', 'soon']) {
      expect(parseDate(text, order)).toBe(null);
    }
    // Words that are part of the date, or of something else: no order reads their numbers right.
    for (const text of [
      'Mar 5, 2026',
      '5 March 2026',
      'March 5-7, 2026',
      '5-7 March 2026',
      'Week 10, Mar 5, 2026',
      'Q3 14 2030',
      'Q3/14/2030',
      'v3.5.2026',
      'Tue 03/05/30',
      '3/14/2030 to 3/18/2030',
      '3月14日2030年',
      '12月5日',
    ]) {
      for (const locale of ['en-US', 'en-GB', 'ja-JP']) {
        expect(parseDate(text, dateFormat(locale).order), `${locale} ${text}`).toBe(null);
      }
    }
  });

  // Copied with its weekday or a label, or with the marks of Chinese, Japanese and Korean.
  it('reads a whole date among words', () => {
    const march5 = new CalendarDate(2030, 3, 5);
    for (const [locale, text, date] of [
      ['en-US', 'Tue, 03/05/2030', march5],
      ['en-GB', 'Tue 05/03/2030', march5],
      ['de-DE', 'Di., 05.03.2030', march5],
      ['hr-HR', 'uto, 05. 03. 2030.', march5],
      ['hu-HU', '2030. 03. 05., kedd', march5],
      ['ru-RU', '05.03.2030 г.', march5],
      ['ar-EG', 'الثلاثاء، ٥\u{200f}/٣\u{200f}/٢٠٣٠', march5],
      ['ko-KR', '2030년 3월 5일 화요일', march5],
      ['ja-JP', '2030年11月25日', new CalendarDate(2030, 11, 25)],
      ['zh-CN', '生日：2030年3月5日', march5],
      ['en-US', '2030年3月5日', march5],
      ['en-US', 'DOB: 03/05/1990', new CalendarDate(1990, 3, 5)],
      ['en-GB', 'Due 2030-03-05', march5],
    ] as const) {
      expect(parseDate(text, dateFormat(locale).order), `${locale} ${text}`).toEqual(date);
    }
  });

  it('leaves out a time after the date', () => {
    const march5 = new CalendarDate(2026, 3, 5);
    for (const [locale, text] of [
      ['en-US', '03/05/2026 10:30'],
      ['en-US', '3/5/2026, 10:30:00\u{202f}AM'],
      ['en-US', '3/5/26 9:05 p.m. '],
      ['en-US', '2026-03-05T10:30:00.000Z'],
      ['en-US', 'Thu, 03/05/2026 10:30'],
      ['de-DE', '05.03.2026, 14:05'],
      ['hr-HR', '05. 03. 2026. 14:05'],
      ['sv-SE', '2026-03-05 10:30'],
      ['sv-SE', '2026-03-05T10:30+01:00'],
      ['ja-JP', '2026年3月5日 10:30'],
      ['ar-EG', '٥/٣/٢٠٢٦ ١٠:٣٠'],
      ['ar-EG', '٥\u{200f}/٣\u{200f}/٢٠٢٦، ٢:٠٥ م'],
      ['bg-BG', '5.03.2026 г., 14:05:09 ч.'],
      ['da-DK', '05.03.2026, 14.05'],
      ['da-DK', '05.03.2026 kl. 14.05.09'],
      ['el-GR', '05/03/2026, 02:05 μ.μ.'],
      ['fi-FI', '5.3.2026 klo 14.05.09'],
      ['fr-CA', '2026-03-05 14 h 05 min 09 s'],
      ['id-ID', '05/03/2026, 14.05'],
      ['ko-KR', '2026. 3. 5. 오후 2:05'],
      ['zh-TW', '2026/03/05 下午02:05'],
    ] as const) {
      const { order, suffix } = dateFormat(locale);
      expect(parseDate(withoutSuffix(text, suffix), order), text).toEqual(march5);
    }
    // A time alone is no date, nor is a text with two dates or two times.
    for (const text of [
      '10:30',
      '03/05 10:30',
      '03/05/2026 10',
      '03/05/2026 10:30 - 11:30',
      '03/05/2026 - 03/06/2026 10:30',
      '3.5.2026 - 6.12.26',
      '3.5.2026 to 6.12.26',
    ]) {
      expect(parseDate(text, order), text).toBe(null);
    }
    // The end of a date with full stops is no time.
    const german = dateFormat('de-DE').order;
    for (const text of ['5. 3.26', '5. 3. 26', '5 3.26', '5. 03.26', '5.3. 2026']) {
      expect(parseDate(text, german, 2026), text).toEqual(march5);
    }
  });

  it('reads eight digits year first only when their year is out of range otherwise', () => {
    const british = dateFormat('en-GB').order;
    expect(parseDate('20101112', british)).toEqual(new CalendarDate(2010, 11, 12));
    expect(parseDate('20102012', british)).toEqual(new CalendarDate(2012, 10, 20));
    expect(parseDate('19991231', order)).toEqual(new CalendarDate(1999, 12, 31));
    // Neither year is in range, or both are: the field's own order.
    expect(parseDate('18051127', british)).toEqual(new CalendarDate(1127, 5, 18));
    expect(parseDate('20101112', british, 2026, [1000, 2100])).toEqual(
      new CalendarDate(1112, 10, 20),
    );
  });

  it('reads a year-first date whatever separates it', () => {
    for (const text of ['2030-03-14', '2030/3/14', '2030.03.14', '2030. 3. 14.']) {
      for (const locale of ['en-US', 'en-GB', 'nl-NL', 'ko-KR']) {
        expect(parseDate(text, dateFormat(locale).order)).toEqual(march14);
      }
    }
    expect(parseDate('2030/17/05', order)).toBe(null);
  });

  // A year with a digit missing or one out of place, never a date someone means.
  it('refuses a year before 1000', () => {
    expect(parseDate('03/14/0095', order)).toBe(null);
    expect(parseDate('0517-12-20', order)).toBe(null);
    expect(parseDate('03/14/1000', order)).toEqual(new CalendarDate(1000, 3, 14));
  });
});
