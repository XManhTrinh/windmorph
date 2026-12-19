// @vitest-environment node
import { CalendarDate } from '@internationalized/date';
import { describe, expect, it } from 'vitest';
import { dateFormat, parseDate } from './date-format';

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
  it('turns away text that is not a real date', () => {
    for (const text of ['', '3/14', '13/14/2030', '2/30/2030', '3/14/203', '003/14/2030', 'soon']) {
      expect(parseDate(text, order)).toBe(null);
    }
  });
});
