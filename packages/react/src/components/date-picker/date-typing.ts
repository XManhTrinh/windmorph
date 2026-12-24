/*
 * A typed date formatted as it's typed, as Material's own code does (Compose's `DateInput`
 * takes digits and shows the separators; Android's `DateFormatTextWatcher` appends them): the
 * locale's separator follows a part once it has all its digits, in the locale's order, and the
 * year takes four. A number keypad on a phone may have no "/", so a whole date can be typed as
 * digits alone. A typed or pasted separator (any character that isn't a digit or a letter)
 * still ends a part early ("3/" is the 3rd); a typed letter is dropped.
 *
 * Text that isn't in that shape stays as the person wrote it, to be read (or refused) as a whole
 * once they're done: a year-first date in a day- or month-first field ("1990-05-17"), and a
 * paste whose numbers don't fit the parts one by one ("Mar 5, 2026").
 */

import { toLatinDigits } from '../../utils/latin-digits';
import { withoutSuffix, type DateFormat } from './date-format';

type Part = DateFormat['order'][number];

/** The digits each part takes before the separator follows. */
const WIDTH: Record<Part, number> = { day: 2, month: 2, year: 4 };

const DIGIT = /\d/;
const LETTER = /\p{L}/u;

/** The typed text cut into its parts. */
interface Parts {
  digits: string[];
  /** The part being typed: the last one shown. */
  current: number;
}

/**
 * Cuts `text` into its parts from the start: a separator ends a part, and a digit past a part's
 * last goes to the next one. `from` is the part the text begins in.
 */
function split(text: string, order: Part[], from = 0): Parts {
  const digits = order.map(() => '');
  let current = from;
  for (const char of text) {
    const width = WIDTH[order[current]!];
    if (DIGIT.test(char)) {
      if (digits[current]!.length < width) digits[current] += char;
      else if (current < order.length - 1) digits[++current] = char;
      // Past the year's last digit: dropped, as a field with a maximum length does.
    } else if (!LETTER.test(char) && digits[current] !== '' && current < order.length - 1) {
      current += 1;
    }
  }
  return { digits, current };
}

/** The parts written back with the locale's separators; `trailing` adds one after a full part. */
function join({ digits, current }: Parts, order: Part[], separators: string[], trailing: boolean) {
  let text = '';
  for (let index = 0; index <= current; index += 1) {
    text += digits[index];
    const full = digits[index]!.length === WIDTH[order[index]!];
    if (index < current || (trailing && full && index < order.length - 1)) {
      text += separators[index] ?? '';
    }
  }
  return text;
}

/** Where a part's digits start in the text `join` writes. */
function startOf(part: number, digits: string[], separators: string[]) {
  let start = 0;
  for (let index = 0; index < part; index += 1) {
    start += digits[index]!.length + (separators[index] ?? '').length;
  }
  return start;
}

/**
 * The parts of a text this field wrote, each where its separators put it, empty ones too
 * ("12//2030"); `null` for any other text (a `YYYY-MM-DD` date in a day-first field, a refused
 * paste).
 */
function read(text: string, order: Part[], separators: string[]): Parts | null {
  const digits = order.map(() => '');
  let at = 0;
  for (let part = 0; part < order.length; part += 1) {
    while (digits[part]!.length < WIDTH[order[part]!] && DIGIT.test(text[at] ?? '')) {
      digits[part] = digits[part]! + text[at]!;
      at += 1;
    }
    if (at === text.length) return { digits, current: part };
    if (part === order.length - 1) break;
    if (!text.startsWith(separators[part]!, at)) return null;
    at += separators[part]!.length;
  }
  // What some locales write after the year ("31. 12. 2030.").
  return /\d/.test(text.slice(at)) ? null : { digits, current: order.length - 1 };
}

export interface TypedText {
  text: string;
  /** Where the caret goes in `text`. */
  caret: number;
}

export interface TypedEdit {
  /** The text before the edit. */
  previous: string;
  /** The text the browser made of it. */
  next: string;
  /** The caret in `next`. */
  caret: number;
  /** The `input` event's `inputType`, when known. */
  inputType?: string | undefined;
}

/**
 * Formats a typed date after an edit, as Material's date input does: the separators are added
 * after the day and the month (in the locale's order), deleting goes back over a separator (a
 * Backspace just after one deletes it and the digit before it, Delete just before one, it and
 * the digit after), the year stops at four digits, and the caret stays among the same digits,
 * so a part corrected in the middle keeps it there. The other parts keep their digits, also
 * while the edited one is empty ("12//2030"). Digits of any script are written as 0-9.
 * `suffix` is what the locale writes after the date ("31.12.2030 г."), which a copied one has.
 */
export function formatTypedDate(
  typed: TypedEdit,
  order: Part[],
  separators: string[],
  suffix = '',
): TypedText {
  const { previous, caret, inputType } = typed;
  const next = toLatinDigits(typed.next);
  if (next === previous) return { text: next, caret };
  const change = findChange(previous, next, caret);
  if (change) {
    const written = read(previous, order, separators);
    // Kept as written so far, it stays so until only digits are left of it.
    if (!written && !/^\d*$/.test(next)) return { text: next, caret };
    if (written) return editParts(written, change, { ...typed, next }, order, separators);
  }

  // A new text: read from the start, unless it has more to it than the digits of the parts.
  const body = withoutSuffix(next, suffix);
  if (!fits(body, order)) return { text: next, caret };
  const deleting = inputType?.startsWith('delete') ?? next.length < previous.length;
  const text = join(split(body, order), order, separators, !deleting);
  if (caret >= next.length) return { text, caret: text.length };
  const digitsBefore = [...next.slice(0, caret)].filter((char) => DIGIT.test(char)).length;
  return { text, caret: afterDigit(text, digitsBefore) };
}

/**
 * Whether a text of several characters (a paste, a keyboard's suggestion) can be cut into the
 * parts from `from` on without a digit landing in another part than the one it was written in:
 * digits alone, or numbers no longer than their parts, with no words. A single character always
 * can.
 */
function fits(text: string, order: Part[], from = 0) {
  if (text.length < 2) return true;
  if (LETTER.test(text)) return false;
  const numbers = text.match(/\d+/g) ?? [];
  if (numbers.length < 2) return true;
  return numbers.every((number, index) => {
    const part = order[from + index];
    return part !== undefined && number.length <= WIDTH[part];
  });
}

/** What an edit put in and took out, from `start` to `end` of the text before it. */
interface Change {
  start: number;
  end: number;
  inserted: string;
}

/** `null` when the edit replaced the whole text, or can't be told from the two texts. */
function findChange(previous: string, next: string, caret: number): Change | null {
  // What follows the caret was there before; what comes before it is the same up to the edit.
  const end = previous.length - (next.length - caret);
  if (end < 0 || previous.slice(end) !== next.slice(caret)) return null;
  let start = 0;
  while (start < end && start < caret && previous[start] === next[start]) start += 1;
  if (start === 0 && end === previous.length) return null;
  return { start, end, inserted: next.slice(start, caret) };
}

/**
 * An edit of a text this field wrote: only the part (or the selected parts) it was made in
 * change. Read again from the start, an emptied day would take the year's digits, and another
 * date be stored.
 */
function editParts(
  written: Parts,
  { start, end, inserted }: Change,
  { previous, next, caret, inputType }: TypedEdit,
  order: Part[],
  separators: string[],
): TypedText {
  const removed = previous.slice(start, end);
  const last = order.length - 1;
  const { digits, current } = written;
  const starts = order.map((_, part) => startOf(part, digits, separators));
  // Among a separator's characters the edit is at the end of the part before it.
  let part = current;
  while (part > 0 && starts[part]! > start) part -= 1;
  let offset = Math.min(start - starts[part]!, digits[part]!.length);

  const kept = digits.map(
    (text, index) =>
      text.slice(0, Math.max(0, start - starts[index]!)) +
      text.slice(Math.max(0, end - starts[index]!)),
  );
  if (inserted === '') {
    // A deletion that took only a separator takes the digit beside it too; beside an empty part
    // the caret moves into that first. What follows the last part goes on its own.
    const afterLast = start >= starts[last]! + digits[last]!.length;
    if (removed !== '' && !DIGIT.test(removed) && !(current === last && afterLast)) {
      if (inputType === 'deleteContentForward') {
        if (part < last) {
          if (kept[part + 1] === '') [part, offset] = [part + 1, 0];
          else kept[part + 1] = kept[part + 1]!.slice(1);
        }
      } else if (offset > 0) {
        offset -= 1;
        kept[part] = kept[part]!.slice(0, offset) + kept[part]!.slice(offset + 1);
      }
    }
    // Deleted to the end, the text ends here; no separator is left after an empty part.
    let shown = end === previous.length ? part : current;
    while (shown > part && kept[shown] === '' && kept[shown - 1] === '') shown -= 1;
    if (kept.every((text) => text === '')) return { text: '', caret: 0 };
    return {
      text: join({ digits: kept, current: shown }, order, separators, false),
      caret: startOf(part, kept, separators) + offset,
    };
  }

  if (removed === '' && end === previous.length && order[0] !== 'year' && current === last) {
    const text = typeYearFirst(digits, previous.slice(starts[last]!), inserted, next, order);
    if (text) return { text, caret: text.length };
  }
  if (!fits(inserted, order, part)) return { text: next, caret };

  let shown = current;
  if (part < last && kept.slice(part + 1).every((text) => text === '')) {
    // Nothing after it: the digits flow on into the next parts, as when typing at the end.
    const head = kept[part]!.slice(0, offset) + inserted;
    const flowed = split(head + kept[part]!.slice(offset), order, part);
    for (let index = part; index <= last; index += 1) kept[index] = flowed.digits[index]!;
    shown = Math.max(flowed.current, part);
    const typed = split(head, order, part);
    [part, offset] = [typed.current, typed.digits[typed.current]!.length];
  } else {
    // The parts after it keep their digits, so one too many is dropped, as past the last part's.
    let changed = false;
    for (const char of inserted) {
      const partEnd = offset === kept[part]!.length;
      if (DIGIT.test(char)) {
        const width = WIDTH[order[part]!];
        const after = part < last ? kept[part + 1]! : null;
        if (kept[part]!.length === width) {
          // At the end of a full part, the next one takes the digit if it has room.
          if (!partEnd || after === null || after.length === WIDTH[order[part + 1]!]) continue;
          [part, offset] = [part + 1, 0];
        }
        kept[part] = kept[part]!.slice(0, offset) + char + kept[part]!.slice(offset);
        offset += 1;
        changed = true;
      } else if (!LETTER.test(char) && partEnd && kept[part] !== '' && part < last) {
        [part, offset] = [part + 1, 0];
      }
    }
    if (!changed) {
      return {
        text: join({ digits: kept, current: shown }, order, separators, false),
        caret: startOf(part, kept, separators) + offset,
      };
    }
  }
  const text = join({ digits: kept, current: shown }, order, separators, true);
  // A part's last digit moves on past its separator, as at the end; a part still short keeps the
  // caret for its next digit.
  if (part < last && offset === WIDTH[order[part]!]) [part, offset] = [part + 1, 0];
  return { text, caret: Math.min(startOf(part, kept, separators) + offset, text.length) };
}

/**
 * A year-first date typed in a day- or month-first field: its year came apart into the first two
 * parts, and it's put together again once a typed separator tells the two apart. Straight after
 * the year when its digits can't be those parts ("19/90/" and "-" is "1990-"), so "12/31/-" stays
 * the 31st of December; else with the third part ("20/12/05", "-" and "1" is "2012-05-1", where
 * the separator is kept meanwhile: a short year with a full stop after it is a date too).
 * `tail` is the third part and what follows it, `next` the whole text with `char` typed at its
 * end. `null` for any other edit.
 */
function typeYearFirst(
  digits: string[],
  tail: string,
  char: string,
  next: string,
  order: Part[],
): string | null {
  const [first, second, third] = digits as [string, string, string];
  if (char.length !== 1 || first.length < 2 || second.length < 2 || third.length > 2) return null;
  const isDigit = DIGIT.test(char);
  if (!isDigit && LETTER.test(char)) return null;
  const separator = tail.slice(third.length);
  if (third === '') return isDigit || areParts(first, second, order) ? null : first + second + char;
  if (first !== '19' && first !== '20') return null;
  if (!isDigit) return next;
  return separator ? first + second + separator + third + separator + char : null;
}

/** Whether the two can be the field's first two parts: a day and a month, in its order. */
function areParts(first: string, second: string, order: Part[]) {
  const can = (part: Part, value: number) => value >= 1 && value <= (part === 'month' ? 12 : 31);
  return can(order[0]!, Number(first)) && can(order[1]!, Number(second));
}

/** The index just after the `count`th digit of `text` (0 for none). */
function afterDigit(text: string, count: number) {
  if (count === 0) return 0;
  let seen = 0;
  for (let index = 0; index < text.length; index += 1) {
    if (DIGIT.test(text[index]!) && ++seen === count) return index + 1;
  }
  return text.length;
}

/** The format hint cut into its parts' placeholders and the words between and after them. */
export interface HintParts {
  placeholders: string[];
  /** After each placeholder: the separators, then whatever ends the hint. */
  after: string[];
}

const HINT = /^(\p{L}+)(\P{L}+)(\p{L}+)(\P{L}+)(\p{L}+)(.*)$/u;

/** The hint's parts ("DD", "/", "MM", "/", "YYYY"), or `null` for a hint not shaped as three. */
export function hintParts(hint: string): HintParts | null {
  const match = HINT.exec(hint);
  if (!match) return null;
  return {
    placeholders: [match[1]!, match[3]!, match[5]!],
    after: [match[2]!, match[4]!, match[6]!],
  };
}

/**
 * What the hint still shows after `text`: "27/" leaves "MM/YYYY", "27/1" leaves "M/YYYY".
 * Empty when the text is empty, complete or not as this field would have formatted it (a
 * `YYYY-MM-DD` date, a refused text kept from before).
 */
export function remainingHint(
  text: string,
  order: Part[],
  separators: string[],
  hint: HintParts | null,
): string {
  if (!hint || text === '') return '';
  const parts = split(text, order);
  if (
    text !== join(parts, order, separators, false) &&
    text !== join(parts, order, separators, true)
  ) {
    return '';
  }
  const { current, digits } = parts;
  const last = order.length - 1;
  if (current === last && digits[last]!.length === WIDTH[order[last]!]) return '';
  // A separator after a full part moves `current` on, so the part being typed has its
  // separator still to come.
  let rest = hint.placeholders[current]!.slice(digits[current]!.length) + hint.after[current]!;
  for (let index = current + 1; index < order.length; index += 1) {
    rest += hint.placeholders[index]! + hint.after[index]!;
  }
  return rest;
}
