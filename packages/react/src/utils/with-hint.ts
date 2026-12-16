/**
 * Fills `{hint}` in a field's words, the app's own included, with its format ("MM/DD/YYYY",
 * "HH:MM"). A function replacement, so a `$` in the hint is never read as a pattern.
 */
export const withHint = (words: string, hint: string) => words.replaceAll('{hint}', () => hint);
