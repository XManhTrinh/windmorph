'use client';

import { createContext, useContext, useMemo, type DOMAttributes, type Ref } from 'react';
import { mergeProps, mergeRefs, type PressEvent } from 'react-aria';

/** Props an overlay trigger (dialog, menu) gives the button that opens it. */
export interface TriggerContextValue extends DOMAttributes<HTMLElement> {
  onPress?: (event: PressEvent) => void;
  /** Menus open on press start. */
  onPressStart?: (event: PressEvent) => void;
  /** Menu triggers keep focus where it is on press (React Aria `useMenuTrigger`). */
  preventFocusOnPress?: boolean;
  'aria-haspopup'?: boolean | 'dialog' | 'menu' | 'listbox' | 'tree' | 'grid' | 'true' | 'false';
  'aria-expanded'?: boolean;
  'aria-controls'?: string;
  /** Set by `MenuTrigger` while its menu is open: the state layer keeps a pressed layer. */
  'data-menu-open'?: true;
  id?: string;
  /** The trigger element, e.g. for positioning a menu next to it. */
  ref?: Ref<HTMLElement>;
}

/**
 * Lets an overlay trigger wire up whichever button-like child opens it (Button,
 * IconButton, Fab, a pressable Card) without cloning elements: `ButtonBase` merges these
 * props into its own. Overlays reset it to `null` so buttons inside them are unaffected.
 */
export const TriggerContext = createContext<TriggerContextValue | null>(null);

/**
 * The value a trigger gives its button: its own props merged into an enclosing trigger's,
 * so triggers nest (a `TooltipTrigger` around a `MenuTrigger`, or the other way round)
 * and the button gets both. Handlers are chained, refs merged and ids kept in sync (React
 * Aria `mergeProps`); for other props the inner trigger wins.
 */
export function useTriggerProps(own: TriggerContextValue): TriggerContextValue {
  const outer = useContext(TriggerContext);
  const ref = useMergedRef(own.ref, outer?.ref);
  return outer ? { ...(mergeProps(outer, own) as TriggerContextValue), ref } : own;
}

/**
 * Two refs as one that stays the same while they do: a new one each time would have a router's
 * link stop and start watching its element, and drop what it was prefetching; @internal
 */
export function useMergedRef<Element>(
  first: Ref<Element> | undefined,
  second: Ref<Element> | undefined,
): Ref<Element> | undefined {
  return useMemo(
    () => (first && second ? mergeRefs(first, second) : (first ?? second)),
    [first, second],
  );
}
