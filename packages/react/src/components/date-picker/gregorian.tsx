'use client';

import { GregorianCalendar, toCalendar, type DateValue } from '@internationalized/date';
import { useMemo, type ReactNode } from 'react';
import { I18nProvider, useLocale } from 'react-aria';
import { PageLocaleContext, usePageLocaleInfo } from '../../primitives/use-page-locale';

/*
 * The pickers run in the Gregorian calendar in every locale, as the typed dates do and as
 * Material's own code does: some locales have a calendar of their own (Buddhist for `th-TH`,
 * Persian for `fa-IR`, or a `-u-ca-` in the tag), whose years `min`, `max` and `yearRange`
 * don't count in. The words, the digits and the week's first day stay the locale's.
 */

/** For React Stately's `createCalendar`: the Gregorian calendar, whatever the locale's own is. */
export const createGregorianCalendar = () => new GregorianCalendar();

/**
 * A date the app gives, which can be in any calendar, in the pickers' own: they read, show and
 * compare its year, and React Stately gives dates in the calendar its value came in.
 */
export function toGregorian<T extends DateValue | null | undefined>(date: T): T {
  if (!date || date.calendar.identifier === 'gregory') return date;
  return toCalendar(date, new GregorianCalendar()) as T;
}

const tags = new Map<string, string>();

/** `locale` with its dates in the Gregorian calendar; the same tag when they already are. */
function gregorian(locale: string): string {
  let tag = tags.get(locale);
  if (tag === undefined) {
    // Only where it changes something: React Aria's words are looked up by the plain tag, and the
    // ISO calendar is the Gregorian one with its weeks from Monday.
    const { calendar } = new Intl.DateTimeFormat(locale).resolvedOptions();
    const own = calendar === 'gregory' || calendar === 'iso8601';
    tag = own ? locale : new Intl.Locale(locale, { calendar: 'gregory' }).toString();
    tags.set(locale, tag);
  }
  return tag;
}

/** Writes and announces the dates inside, the picker's and React Aria's, in that calendar. */
export function GregorianLocale({ children }: { children: ReactNode }) {
  const page = usePageLocaleInfo();
  const { direction } = page;
  const locale = gregorian(page.locale);
  const directed = gregorian(useLocale().locale);
  const value = useMemo(() => ({ locale, direction, directed }), [locale, direction, directed]);
  return (
    <PageLocaleContext.Provider value={value}>
      <I18nProvider locale={directed}>{children}</I18nProvider>
    </PageLocaleContext.Provider>
  );
}
