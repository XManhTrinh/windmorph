/** The settings a locale formats times and dates with that a new script could change. */
function formatSettings(locale: string) {
  // `hourCycle` is resolved only for a format that shows the hour.
  const { hourCycle, calendar } = new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
  }).resolvedOptions();
  return { hourCycle, calendar };
}

/** `Intl.Locale`'s text info: a method in the standard, a getter in engines that shipped it early. */
interface LocaleTextInfo {
  getTextInfo?: () => { direction?: string };
  textInfo?: { direction?: string };
}

/**
 * Whether the engine reads the tag in `direction`, as React Aria's `isRTL` asks it: the text info
 * of the maximized locale, else nothing to contradict (React Aria then reads the script).
 */
function readsAs(tag: string, direction: 'ltr' | 'rtl') {
  const locale = new Intl.Locale(tag).maximize() as Intl.Locale & LocaleTextInfo;
  const info = typeof locale.getTextInfo === 'function' ? locale.getTextInfo() : locale.textInfo;
  return !info?.direction || info.direction === direction;
}

/** The locale in `script`, keeping the hour cycle and calendar the new script would change. */
function rescripted(locale: string, script: string): string {
  const kept = formatSettings(locale);
  const plain = formatSettings(new Intl.Locale(locale, { script }).toString());
  // Never a numbering system: React Aria's number parser would then refuse other digits.
  const options: Intl.LocaleOptions = { script };
  if (kept.hourCycle && kept.hourCycle !== plain.hourCycle) options.hourCycle = kept.hourCycle;
  if (kept.calendar !== plain.calendar) options.calendar = kept.calendar;
  return new Intl.Locale(locale, options).toString();
}

function withDirection(locale: string, direction: 'ltr' | 'rtl'): string {
  try {
    const script = direction === 'rtl' ? 'Arab' : 'Latn';
    const tag = rescripted(locale, script);
    if (readsAs(tag, direction)) return tag;
    // WebKit reads a locale's direction from its language's data, which a tag in another script
    // doesn't reach (`en-Arab-US` is left to right there), so the tag drops the language:
    // `und-Arab-US` is the script's own language, right to left in every engine. React Aria's words
    // there are English (its fallback), and its own formats the browser's default locale's.
    const neutral = new Intl.Locale(locale, { language: 'und', script }).toString();
    if (readsAs(neutral, direction)) return neutral;
  } catch {
    // A locale that can't be read falls through to one of the direction.
  }
  return direction === 'rtl' ? 'ar' : 'en-US';
}

const directed = new Map<string, string>();

/**
 * The locale with the given direction, for React Aria, which reads direction only from its
 * locale (the engine's text info for it, else its script): `en-US` → `en-Arab-US` for RTL, `ar` →
 * `ar-Latn` for LTR. The tag keeps the hour cycle and calendar the new script would change
 * (`zh-Hant-TW` → `zh-Arab-TW-u-hc-h12`), never the digits, so React Aria inputs there still read
 * Latin ones (an app's own `-u-nu-` stays). Other locale data falls back to the language's
 * (`en-GB` dates as `en`'s), so the tag is for React Aria only: `DomDirectionLocale` keeps the
 * page's locale for the components' own formatting and `useLocale`. An engine that reads the
 * direction from the language alone (WebKit, where `en-Arab-US` is left to right) gets the
 * script without the language (`und-Arab-US`), whose React Aria words are English. A locale that
 * can't be read gives `ar` or `en-US`.
 */
export function localeWithDirection(locale: string, direction: 'ltr' | 'rtl'): string {
  const key = `${direction} ${locale}`;
  let result = directed.get(key);
  if (result === undefined) {
    result = withDirection(locale, direction);
    directed.set(key, result);
  }
  return result;
}
