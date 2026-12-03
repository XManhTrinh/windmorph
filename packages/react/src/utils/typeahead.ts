import { useMemo, type RefObject } from 'react';
import { ListKeyboardDelegate } from 'react-aria';
import type { Collection, DisabledBehavior, Key, Node } from 'react-stately';

/** One character typed once or several times over ("p", "ppp"). */
function repeatedCharacter(search: string): string | null {
  const [first, ...rest] = Array.from(search);
  return first !== undefined && rest.every((character) => character === first) ? first : null;
}

/**
 * A list keyboard delegate whose typeahead follows the M3 menu keyboard table: "Letters —
 * Focus moves to the next menu item starting with letter". React Aria's search starts at the
 * focused item before 3.54 and after it since, so this one looks by itself. A single character
 * (or the same one repeated, as WAI-ARIA's typeahead cycles) searches from the item after the
 * focused one (or after `currentKey`, a closed `Select`'s chosen option, when nothing has
 * focus), wrapping to the top. A longer search is React Aria's, which refines the match, except
 * on a closed `Select`, where it starts at the chosen option.
 */
export class TypeaheadKeyboardDelegate<T> extends ListKeyboardDelegate<T> {
  private readonly currentKey: Key | null;
  private readonly find: (text: string, from: Key | null) => Key | null;

  constructor(
    options: ConstructorParameters<typeof ListKeyboardDelegate<T>>[0],
    currentKey: Key | null = null,
  ) {
    super(options);
    this.currentKey = currentKey;
    const { collection, collator } = options;
    this.find = (text, from) => {
      for (let key = from; key !== null; key = this.getNextKey(key)) {
        const start = collection.getItem(key)?.textValue.slice(0, text.length);
        if (start && collator?.compare(start, text) === 0) return key;
      }
      return null;
    };
  }

  override getKeyForSearch(search: string, fromKey?: Key | null): Key | null {
    const character = repeatedCharacter(search);
    if (character === null && fromKey != null) return super.getKeyForSearch(search, fromKey);
    const start = fromKey ?? this.currentKey;
    if (character === null) {
      return (
        (start == null ? null : this.find(search, start)) ?? this.find(search, this.getFirstKey())
      );
    }
    return (
      (start == null ? null : this.find(character, this.getNextKey(start))) ??
      this.find(character, this.getFirstKey())
    );
  }
}

/** What {@link useTypeaheadDelegate} reads from a list or tree state. */
interface TypeaheadState<T> {
  collection: Collection<Node<T>>;
  disabledKeys: Set<Key>;
  selectionManager: { disabledBehavior: DisabledBehavior };
}

/**
 * The {@link TypeaheadKeyboardDelegate} for a collection, built as React Aria builds its
 * default list delegate (a search collator, here the caller's, the state's disabled keys and
 * behaviour), for `useListBox`, `useMenu` or `useSelect`'s `keyboardDelegate`. Pass the
 * page's collator (`usePageCollator(TYPEAHEAD_COLLATION)`), so typeahead matches in the page's
 * language in a region laid out the other way too.
 * `disabledBehavior` overrides the state's (a closed `Select`'s typeahead skips disabled
 * options even when its list lets them take focus); `currentKey` is where a search starts
 * when nothing has focus.
 */
export function useTypeaheadDelegate<T>(
  state: TypeaheadState<T>,
  ref: RefObject<HTMLElement | null>,
  collator: Intl.Collator,
  {
    disabledBehavior = state.selectionManager.disabledBehavior,
    currentKey = null,
  }: { disabledBehavior?: DisabledBehavior; currentKey?: Key | null } = {},
): TypeaheadKeyboardDelegate<T> {
  const { collection, disabledKeys } = state;
  return useMemo(
    () =>
      new TypeaheadKeyboardDelegate<T>(
        { collection, disabledKeys, disabledBehavior, ref, collator },
        currentKey,
      ),
    [collection, disabledKeys, disabledBehavior, ref, collator, currentKey],
  );
}
