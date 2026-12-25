const DECIMAL = /\p{Nd}/u;

/**
 * The text with its decimal digits, of any script, as 0-9: a person types and pastes the ones
 * their keyboard has (Arabic, Persian, Devanagari, an input method's full-width ones). The
 * text keeps its length, so a caret in it stays where it was.
 */
export function toLatinDigits(text: string): string {
  return text.replace(/\p{Nd}/gu, (digit) => {
    const code = digit.codePointAt(0)!;
    // Beyond U+FFFF a digit takes two characters; those are of scripts no form is filled in with.
    if (code > 0xffff) return digit;
    // Each set of ten starts at a code ending in 0, or in 6 where that isn't a digit.
    const row = code & ~0xf;
    return String(code - (DECIMAL.test(String.fromCodePoint(row)) ? row : row + 6));
  });
}
