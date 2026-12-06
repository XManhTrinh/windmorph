/** A padding utility that reaches an element's inline sides: `p-*`, `px-*`, `ps-*` … `pr-*`. */
const INLINE_PADDING = /^(?:p|px|ps|pe|pl|pr)-/;

/** An arbitrary property that sets an inline padding: `[padding:…]`, `[padding-inline:…]` … */
const INLINE_PADDING_PROPERTY = /^\[padding(?:-inline(?:-start|-end)?|-left|-right)?:/;

/**
 * Whether a class list pads an element's inline sides, under any variant (`md:px-4`) and
 * with `!` at either end. A dialog's content takes the panel's side padding as its own
 * (`dialog-styles.ts`); where an app pads either itself, the content leaves it, so the app's
 * padding keeps its meaning. A variant counts too: the fallback is the layout the app's
 * classes were written for. Inline `style` padding isn't read.
 */
export function padsInline(className: string | undefined): boolean {
  if (!className) return false;
  return className.split(/\s+/).some((token) => {
    // The utility after its variants: the last `:` outside brackets.
    let depth = 0;
    let start = 0;
    for (let index = 0; index < token.length; index++) {
      const char = token[index];
      if (char === '[' || char === '(') depth++;
      else if (char === ']' || char === ')') depth--;
      else if (char === ':' && depth === 0) start = index + 1;
    }
    const utility = token.slice(start).replace(/^!|!$/g, '');
    return INLINE_PADDING.test(utility) || INLINE_PADDING_PROPERTY.test(utility);
  });
}
