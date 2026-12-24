import { describe, expect, it } from 'vitest';
import { toLatinDigits } from './latin-digits';

describe('toLatinDigits', () => {
  it('reads the digits every numbering system of Intl writes', () => {
    for (const system of Intl.supportedValuesOf('numberingSystem')) {
      const number = new Intl.NumberFormat('en', { numberingSystem: system, useGrouping: false });
      const text = number.format(1234567890);
      // Those with no decimal digits of their own (Chinese numerals), and the few outside the
      // Basic Multilingual Plane, which no keyboard types into a form.
      if (!/^\p{Nd}{10}$/u.test(text) || text.length !== 10) continue;
      expect(toLatinDigits(text), system).toBe('1234567890');
    }
  });

  it('leaves everything else, and the text’s length, as they are', () => {
    expect(toLatinDigits('٠٥/٠٣/٢٠٣٠')).toBe('05/03/2030');
    expect(toLatinDigits('２７ mars')).toBe('27 mars');
    expect(toLatinDigits('²½一')).toBe('²½一');
  });
});
