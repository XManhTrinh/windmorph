/*
 * A typed date formatted as it's typed, as Material's own code does (Compose's `DateInput`
 * takes digits and shows the separators; Android's `DateFormatTextWatcher` appends them): the
 * locale's separator follows a part once it has all its digits, in the locale's order, and the
 * year takes four. A number keypad on a phone may have no "/", so a whole date can be typed as
 * digits alone. A typed or pasted separator (any character that isn't a digit or a letter)
 * still ends a part early ("3/" is the 3rd); letters are dropped.
 */

import type { DateFormat } from './date-format';

type Part = DateFormat['order'][number];

/** The digits each part takes before the separator follows. */
const WIDTH: Record<Part, number> = { day: 2, month: 2, year: 4 };

const DIGIT = /\d/;
const LETTER = /\p{L}/u;
/** The start of a `YYYY-MM-DD` date, which is read as that in every order. */
const ISO_PREFIX = /^\d{4}-\d{0,2}(?:-\d{0,2})?$/;

/** The typed text cut into its parts: those before `current` are done. */
interface Parts {
  digits: string[];
  /** The part being typed. */
  current: number;
}

function split(text: string, order: Part[]): Parts {
  const digits = order.map(() => '');
  let current = 0;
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
 * so a part corrected in the middle keeps it there. A `YYYY-MM-DD` date (an autofill, or one
 * typed that way) is left as it is, since it's read as that in every order.
 */
export function formatTypedDate(edit: TypedEdit, order: Part[], separators: string[]): TypedText {
  let { next, caret } = edit;
  const { previous, inputType } = edit;
  const deleting = inputType?.startsWith('delete') ?? next.length < previous.length;
  // A deletion that took only a separator takes the digit beside it too.
  if (
    (inputType === 'deleteContentBackward' || inputType === 'deleteContentForward') &&
    next.length < previous.length
  ) {
    const removed = previous.slice(caret, caret + previous.length - next.length);
    if (removed !== '' && !DIGIT.test(removed) && previous.startsWith(next.slice(0, caret))) {
      if (inputType === 'deleteContentBackward') {
        const before = lastDigitBefore(next, caret);
        if (before >= 0) {
          next = next.slice(0, before) + next.slice(caret);
          caret = before;
        }
      } else {
        const after = firstDigitFrom(next, caret);
        if (after >= 0) next = next.slice(0, caret) + next.slice(after + 1);
      }
    }
  }
  // A year typed first in a day- or month-first field ("1990-…"): the separators added after its
  // first two digits come out again, and the text stays as typed. Only when those four digits
  // can't be the first two parts ("19" is no month), so "12/31/-" stays the 31st of December.
  if (order[0] !== 'year') {
    const plain = withoutSeparators(next, separators);
    if (ISO_PREFIX.test(plain.text) && !startsWithParts(plain.text, order)) {
      return { text: plain.text, caret: plain.caret(caret) };
    }
  }
  const parts = split(next, order);
  const text = join(parts, order, separators, !deleting);
  if (caret >= next.length) return { text, caret: text.length };
  const digitsBefore = [...next.slice(0, caret)].filter((char) => DIGIT.test(char)).length;
  let at = afterDigit(text, digitsBefore);
  // Typing a part's last digit in the middle moves on past its separator, as at the end; a part
  // still short keeps the caret for its next digit, and a deletion stays where it was.
  if (!deleting && at > 0) {
    const before = split(text.slice(0, at), order);
    const full = before.digits[before.current]!.length === WIDTH[order[before.current]!];
    if (full) while (at < text.length && !DIGIT.test(text[at]!)) at += 1;
  }
  return { text, caret: Math.min(at, text.length) };
}

/** Whether the first four digits of `text` can be its first two parts (a month and a day…). */
function startsWithParts(text: string, order: Part[]) {
  const first = Number(text.slice(0, 2));
  const second = Number(text.slice(2, 4));
  const fits = (part: Part, value: number) => value >= 1 && value <= (part === 'month' ? 12 : 31);
  return fits(order[0]!, first) && fits(order[1]!, second);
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

function lastDigitBefore(text: string, index: number) {
  for (let at = index - 1; at >= 0; at -= 1) if (DIGIT.test(text[at]!)) return at;
  return -1;
}

function firstDigitFrom(text: string, index: number) {
  for (let at = index; at < text.length; at += 1) if (DIGIT.test(text[at]!)) return at;
  return -1;
}

/** `text` without the locale's separators, and where a caret in `text` lands in it. */
function withoutSeparators(text: string, separators: string[]) {
  const characters = new Set(separators.join('').replace(/-/g, ''));
  const kept: number[] = [];
  let result = '';
  for (let index = 0; index < text.length; index += 1) {
    if (characters.has(text[index]!)) continue;
    kept.push(index);
    result += text[index];
  }
  return {
    text: result,
    caret: (caret: number) => kept.filter((index) => index < caret).length,
  };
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
