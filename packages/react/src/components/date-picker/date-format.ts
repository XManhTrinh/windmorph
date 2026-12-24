import { CalendarDate } from '@internationalized/date';
import { toLatinDigits } from '../../utils/latin-digits';

/*
 * Typed date entry: the separators are added as the digits are typed (`date-typing.ts`), any
 * of dashes, spaces, slashes, dots or commas still work between the parts, the month and day
 * take an optional leading zero, and the date is written in full once the person is done
 * (Enter or leaving the field). The order of the parts, their separators and the format hint
 * ("MM/DD/YYYY") come from the locale's numeric date format, always in the Gregorian calendar
 * with Latin digits so what is shown can be typed back.
 */

type Part = 'day' | 'month' | 'year';

/**
 * The order a typed date's parts are in: `"day-month-year"` (31/12/2030), `"month-day-year"`
 * (12/31/2030) or `"year-month-day"` (2030/12/31), with the locale's separators. Left out, the
 * locale's own order.
 */
export type DateOrder = 'day-month-year' | 'month-day-year' | 'year-month-day';

const ORDERS: Record<DateOrder, Part[]> = {
  'day-month-year': ['day', 'month', 'year'],
  'month-day-year': ['month', 'day', 'year'],
  'year-month-day': ['year', 'month', 'day'],
};

export interface DateFormat {
  /** The order the locale writes the parts in, e.g. month, day, year for `en-US`. */
  order: Part[];
  /** The format hint, e.g. "MM/DD/YYYY" (`en-US`) or "DD.MM.YYYY" (`de-DE`). */
  hint: string;
  /** Writes a date in the locale's numeric format, e.g. "03/14/2030". */
  format: (date: CalendarDate) => string;
  /**
   * What the locale writes after the first and the second part, added as a date is typed:
   * `["/", "/"]` (`en-US`), `[".", "."]` (`de-DE`), `[". ", ". "]` (`ko-KR`).
   */
  separators: [string, string];
  /** What the locale writes after the last part: " г." (`bg-BG`), "." (`hr-HR`), else nothing. */
  suffix: string;
}

const HINT: Record<Part, string> = { day: 'DD', month: 'MM', year: 'YYYY' };
/** The direction marks some locales (Arabic ones) put around the parts. */
const BIDI_MARKS = /[\u200e\u200f\u061c]/g;
const SAMPLE = Date.UTC(2000, 10, 22);
const cache = new Map<string, DateFormat>();

/**
 * The numeric date format of `locale`, its parts in `order` when one is given: the locale's
 * separators, leading zeros and digits stay where they are, and the day, month and year take
 * their places in the new order (`fr-FR` month first is `MM/DD/YYYY`).
 */
export function dateFormat(locale: string, order?: DateOrder): DateFormat {
  const cacheKey = order ? `${locale}|${order}` : locale;
  const cached = cache.get(cacheKey);
  if (cached) return cached;
  const formatter = new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    calendar: 'gregory',
    numberingSystem: 'latn',
    timeZone: 'UTC',
  });
  const isPart = (type: string): type is Part =>
    type === 'day' || type === 'month' || type === 'year';
  const own = formatter
    .formatToParts(SAMPLE)
    .map((part) => part.type)
    .filter(isPart);
  const wanted = order ? ORDERS[order] : own;
  /** The parts of `parts` with the day, month and year in the wanted order. */
  const reorder = (parts: Intl.DateTimeFormatPart[]) => {
    const values = new Map(
      parts.filter((part) => isPart(part.type)).map((part) => [part.type, part]),
    );
    let next = 0;
    return parts.map((part) => (isPart(part.type) ? values.get(wanted[next++]!)! : part));
  };
  const hint = reorder(formatter.formatToParts(SAMPLE))
    .map((part) => (part.type === 'literal' ? part.value : (HINT[part.type as Part] ?? '')))
    .join('')
    .replace(BIDI_MARKS, '')
    .trim();
  // The literals between the parts, without the bidi marks (typed text carries none).
  const literals: string[] = [];
  let between: string | null = null;
  for (const part of reorder(formatter.formatToParts(SAMPLE))) {
    if (isPart(part.type)) {
      if (between !== null) literals.push(between);
      between = '';
    } else if (between !== null) {
      between += part.value.replace(BIDI_MARKS, '');
    }
  }
  const result: DateFormat = {
    order: wanted,
    separators: [literals[0] ?? '/', literals[1] ?? '/'],
    suffix: between ?? '',
    hint,
    format: (date) =>
      reorder(formatter.formatToParts(utcDay(date)))
        .map((part) => part.value)
        .join('')
        // In the left-to-right text box a mark would lay "05/03/2030" out as "052030/03/".
        .replace(BIDI_MARKS, ''),
  };
  cache.set(cacheKey, result);
  return result;
}

/** The day at midnight UTC; `Date.UTC` would take the years 0 to 99 for 1900 to 1999. */
function utcDay(date: CalendarDate) {
  return new Date(0).setUTCFullYear(date.year, date.month - 1, date.day);
}

/** A typed or pasted date without what the locale writes after it. */
export function withoutSuffix(text: string, suffix: string) {
  return suffix && text.endsWith(suffix) ? text.slice(0, -suffix.length) : text;
}

/** A two-digit year in the window from 80 years ago to 19 years ahead. */
function expandYear(year: number, digits: number, thisYear: number) {
  if (digits > 2) return year;
  const century = Math.floor(thisYear / 100) * 100;
  const candidate = century + year;
  return candidate > thisYear + 19 ? candidate - 100 : candidate;
}

/** A date with its year first, as a browser's autofill (`bday`) writes it: `1990-05-17`. */
const YEAR_FIRST = /^\D*(\d{4})\D+(\d{1,2})\D+(\d{1,2})\D*$/;
const LETTER = /\p{L}/u;

/**
 * Reads a typed date in the locale's part order. Returns `null` when the text isn't a
 * real date. Accepts any non-digit separators ("3-14-2030", "03 14 2030", "3.14.2030"),
 * eight digits with none ("03142030"), and a two-digit year, in the digits of any script. A
 * year-first date (`YYYY-MM-DD`, what a browser's autofill writes) is read as that in every
 * locale: a four-digit first part can't be a day or a month, so it's never another locale's
 * date read wrongly. Text with words in it is none ("Mar 5, 2026", whose numbers would be read
 * in the wrong places), nor is one in a year before 1000, which is a year with a digit missing.
 */
export function parseDate(
  typed: string,
  order: Part[],
  thisYear = new Date().getFullYear(),
): CalendarDate | null {
  const text = toLatinDigits(typed);
  if (LETTER.test(text)) return null;
  const yearFirst = YEAR_FIRST.exec(text);
  if (yearFirst) {
    return realDate(Number(yearFirst[1]), Number(yearFirst[2]), Number(yearFirst[3]));
  }
  let numbers: string[] = text.match(/\d+/g) ?? [];
  if (numbers.length === 1 && numbers[0]!.length === 8) {
    const digits = numbers[0]!;
    let offset = 0;
    numbers = order.map((part) => {
      const width = part === 'year' ? 4 : 2;
      const slice = digits.slice(offset, offset + width);
      offset += width;
      return slice;
    });
  }
  if (numbers.length !== 3 || order.length !== 3) return null;
  const values: Partial<Record<Part, number>> = {};
  for (const [index, part] of order.entries()) {
    const token = numbers[index]!;
    if (part !== 'year' && token.length > 2) return null;
    if (part === 'year' && token.length !== 2 && token.length !== 4) return null;
    const value = Number(token);
    values[part] = part === 'year' ? expandYear(value, token.length, thisYear) : value;
  }
  const { year = 0, month = 0, day = 0 } = values;
  return realDate(year, month, day);
}

/** The date, or `null` when nobody types it: no such day (31 April, month 13), or year 517. */
function realDate(year: number, month: number, day: number): CalendarDate | null {
  if (year < 1000 || month < 1 || month > 12 || day < 1) return null;
  const first = new CalendarDate(year, month, 1);
  if (day > first.calendar.getDaysInMonth(first)) return null;
  return new CalendarDate(year, month, day);
}
