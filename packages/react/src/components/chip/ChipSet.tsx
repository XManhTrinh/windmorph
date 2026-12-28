'use client';

import {
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  type ComponentPropsWithRef,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { useObjectRef } from 'react-aria';
import { useToggleGroupState, type Key } from 'react-stately';
import { densityAttribute, type Density } from '../../tokens/density';
import { ToggleGroupStateContext } from '../../primitives/ButtonBase';
import { ChipSetDisabledContext } from '../../primitives/ChipSetContext';
import { isTabbable } from '../../utils/focus';
import { cn } from '../../utils/cn';
import { useSelectionChange } from '../../utils/use-selection-change';
import { useSteadyRef } from '../../utils/use-steady-ref';
import {
  focusCheckedRadio,
  notePointerDown,
  radioGroupKeyDown,
} from '../../utils/radio-group-keys';
import { chipSetStyles, type ChipSetLayout } from './chip-styles';

export interface ChipSetClassNames {
  /** The set's container, merged with `className`. */
  root?: string;
}

type Naming =
  | {
      /** Accessible name for the set of chips. Required unless `aria-labelledby` is set. */
      'aria-label': string;
    }
  | {
      /** The id of the element that names the set. Required unless `aria-label` is set. */
      'aria-labelledby': string;
    };

interface ChipSetOwnProps {
  /** The chips. Filter chips take part in the set's selection with a `value`. */
  children: ReactNode;
  /**
   * Filter chip selection: `single` (a radio group: selecting a chip clears the others)
   * or `multiple`. With `none`, each chip keeps its own state. @default "none"
   */
  selectionMode?: 'none' | 'single' | 'multiple';
  /** The selected chips' values (controlled). */
  selectedKeys?: Iterable<Key>;
  /** The chips selected at first (uncontrolled). */
  defaultSelectedKeys?: Iterable<Key>;
  /** Called with the selected chips' values when the selection changes. */
  onSelectionChange?: (keys: Set<Key>) => void;
  /**
   * The last selected chip can be deselected, leaving none. `false` keeps at least one chip
   * selected. @default true
   */
  deselectable?: boolean;
  /**
   * Disables every chip in the set, whatever its kind and whether or not the set has a
   * selection. A chip can't opt out, so keep one that must stay usable outside the set.
   * @default false
   */
  disabled?: boolean;
  /**
   * `wrap` onto new rows, or one row that `scroll`s sideways (M3 suggests scrolling past
   * two rows). @default "wrap"
   */
  layout?: ChipSetLayout;
  /**
   * Web density, `0` to `-3`, for the set and its chips: each step takes 4px off the chips
   * (32px at 0, 24px at -2 and -3) and puts as much more between rows (16px at 0, 24px at -2
   * and -3), so rows stay 48px apart and every chip keeps a 48px touch target of its own. Left
   * out, the set takes the density of the
   * nearest `ThemeProvider` or `ThemeScope`; M3 asks for density to be the reader's choice, so
   * prefer setting it there.
   * @default 0
   */
  density?: Density;
  /** Classes for each part, by slot. */
  classNames?: ChipSetClassNames;
}

export type ChipSetProps = ChipSetOwnProps &
  Naming &
  Omit<ComponentPropsWithRef<'div'>, keyof ChipSetOwnProps | 'aria-label' | 'aria-labelledby'>;

const FOCUSABLE =
  'button:not([disabled]):not([tabindex="-1"]), a[href]:not([tabindex="-1"]), [tabindex="0"]';

/** A chip's root: every kind carries its own token set (`md-comp-<kind>-chip`). */
const CHIP = '[data-tokens*="-chip"]';

function focusables(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((element) =>
    isTabbable(element),
  );
}

/**
 * Keyboard use of a chip set (M3 chips, keyboard navigation): the set is one Tab stop,
 * arrow keys move between its chips (and a chip's remove button), Home and End go to the
 * first and last. Left and right follow the set's direction. Leaving with Tab and coming
 * back returns to the chip that had focus. A single-selection set is a radio group (WAI-ARIA
 * APG): the arrow keys, Home and End select the chip they move to, wrapping at the ends,
 * and Tab enters at the selected chip.
 */
function useChipSetKeyboard(single: boolean) {
  const lastFocused = useRef<HTMLElement | null>(null);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const from = event.currentTarget.ownerDocument.activeElement;
    moveFocus(event);
    const to = event.currentTarget.ownerDocument.activeElement;
    if (event.key !== 'Tab' && to !== from) revealInRow(event.currentTarget, to);
  };

  const moveFocus = (event: KeyboardEvent<HTMLDivElement>) => {
    if (single && radioGroupKeyDown(event)) return;
    const root = event.currentTarget;
    const items = focusables(root);
    const current = items.indexOf(event.target as HTMLElement);
    if (current < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    const rtl = getComputedStyle(root).direction === 'rtl';
    let next: number;
    switch (event.key) {
      case 'ArrowDown':
        next = current + 1;
        break;
      case 'ArrowUp':
        next = current - 1;
        break;
      case 'ArrowRight':
        next = rtl ? current - 1 : current + 1;
        break;
      case 'ArrowLeft':
        next = rtl ? current + 1 : current - 1;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = items.length - 1;
        break;
      case 'Tab':
        // Leave the set: move to its first or last stop, and let the browser go on from there.
        // Without scrolling: that stop can be past the edge of a scrolling row, which would
        // otherwise be left at its far end as focus goes on.
        lastFocused.current = items[current] ?? null;
        (event.shiftKey ? items[0] : items.at(-1))?.focus({ preventScroll: true });
        return;
      default:
        return;
    }
    event.preventDefault();
    items[Math.max(0, Math.min(items.length - 1, next))]?.focus();
  };

  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    // Focus in an overlay opened from the set bubbles here through React's tree: not ours.
    if (!event.currentTarget.contains(event.target)) return;
    const from = event.relatedTarget as Node | null;
    if (from && event.currentTarget.contains(from)) return;
    const target = lastFocused.current;
    lastFocused.current = null;
    if (single && focusCheckedRadio(event)) return;
    if (target && target !== event.target && event.currentTarget.contains(target)) target.focus();
  };

  // A pointer press focuses the chip it lands on, never the one left with Tab.
  const onPointerDown = () => {
    lastFocused.current = null;
  };

  return { onKeyDown, onFocus, onPointerDown };
}

/**
 * Scrolls a sideways-scrolling set just far enough to show the chip the arrow keys moved to,
 * focus ring included: `focus()` scrolls only a chip that is wholly hidden, so one partly past
 * the row's edge stayed clipped. Only the row moves, never the page.
 */
function revealInRow(row: HTMLElement, focused: Element | null) {
  if (!(focused instanceof HTMLElement) || row.scrollWidth <= row.clientWidth) return;
  // The whole chip, not only the button in it that took focus: a chip that holds its
  // buttons draws the focus indicator round itself.
  const chip = focused.closest(CHIP);
  const edges = row.getBoundingClientRect();
  const box = (chip && row.contains(chip) ? chip : focused).getBoundingClientRect();
  // The focus ring: a 3px outline 2px outside the chip.
  const ring = 5;
  const past =
    Math.max(0, box.right + ring - edges.right) - Math.max(0, edges.left - box.left + ring);
  if (past !== 0) row.scrollLeft += past;
}

/**
 * Keeps focus in the set when the focused chip goes away, e.g. after Backspace or Delete
 * removes it (WCAG 2.4.3): focus moves to the next stop, or the previous one at the end,
 * or the set itself once it's empty (or `whenEmptyRef`: the input of a field that holds the chips).
 * The stops are read whenever focus enters a stop or a key is pressed, so the removed one's
 * neighbours are known after it has left the DOM.
 */
export function useFocusNextChipAfterRemoval(
  setRef: RefObject<HTMLElement | null>,
  whenEmptyRef: RefObject<HTMLElement | null> = setRef,
) {
  // The removal renders the app again, and the watch has to outlast that.
  const rootRef = useSteadyRef(setRef);
  const emptyRef = useSteadyRef(whenEmptyRef);
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let focused: HTMLElement | null = null;
    let stops: HTMLElement[] = [];
    const remember = () => {
      const active = root.ownerDocument.activeElement;
      stops = focusables(root).filter((stop) => stop !== emptyRef.current);
      focused = active instanceof HTMLElement && stops.includes(active) ? active : null;
    };
    const forget = (event: globalThis.FocusEvent) => {
      // Focus moving elsewhere (not a removal, which leaves nothing focused) ends the watch.
      if (event.relatedTarget instanceof Node && !root.contains(event.relatedTarget)) {
        focused = null;
      }
    };
    const restore = () => {
      if (!focused || focused.isConnected) return;
      const active = root.ownerDocument.activeElement;
      const lost = focused;
      focused = null;
      if (active && active !== root.ownerDocument.body) return;
      const index = stops.indexOf(lost);
      const next =
        stops.slice(index + 1).find((stop) => stop.isConnected) ??
        stops
          .slice(0, index)
          .reverse()
          .find((stop) => stop.isConnected);
      // The neighbour sits beside the removed chip: focus it without scrolling the page
      // (a press on a partly hidden chip's remove button scrolled it, 2026-10-15).
      (next ?? emptyRef.current)?.focus({ preventScroll: true });
    };
    const observer = new MutationObserver(restore);
    observer.observe(root, { childList: true, subtree: true });
    root.addEventListener('focusin', remember);
    root.addEventListener('keydown', remember, true);
    root.addEventListener('focusout', forget);
    return () => {
      observer.disconnect();
      root.removeEventListener('focusin', remember);
      root.removeEventListener('keydown', remember, true);
      root.removeEventListener('focusout', forget);
    };
  }, [rootRef, emptyRef]);
}

/**
 * M3 chip set: a labelled group of chips, 8px apart in a row, that wraps or scrolls sideways.
 * Wrapped rows are 16px apart, so each chip's 48px touch target is its own. It is one Tab
 * stop, and arrow keys move between its chips. With `selectionMode`, its filter
 * chips (each with a `value`) share one selection; a single selection is a radio group,
 * whose arrow keys select as they move. `disabled` disables every chip in it.
 *
 * @example
 * <ChipSet aria-label="Diet" selectionMode="multiple" defaultSelectedKeys={['vegan']}>
 *   <FilterChip value="vegan">Vegan</FilterChip>
 *   <FilterChip value="gluten-free">Gluten-free</FilterChip>
 * </ChipSet>
 */
export function ChipSet({
  children,
  selectionMode = 'none',
  selectedKeys,
  defaultSelectedKeys,
  onSelectionChange,
  deselectable = true,
  disabled,
  layout,
  density,
  classNames,
  className,
  ref,
  onKeyDown,
  onFocus,
  onPointerDown,
  ...rest
}: ChipSetProps) {
  // A set inside a disabled set is disabled too.
  const isDisabled = useContext(ChipSetDisabledContext) || Boolean(disabled);
  // Only real changes reach the app: a press on the last selected chip of a set that isn't
  // `deselectable` used to call `onSelectionChange` with the selection it already had.
  const selectionChange = useSelectionChange(onSelectionChange);
  const state = useToggleGroupState({
    selectionMode: selectionMode === 'single' ? 'single' : 'multiple',
    selectedKeys,
    defaultSelectedKeys,
    onSelectionChange: selectionChange.onChange,
    disallowEmptySelection: !deselectable,
    isDisabled,
  });
  useLayoutEffect(() => {
    selectionChange.track(state.selectedKeys);
  });
  const keyboard = useChipSetKeyboard(selectionMode === 'single');
  const rootRef = useObjectRef(ref);
  useFocusNextChipAfterRemoval(rootRef);
  return (
    <div
      role={selectionMode === 'single' ? 'radiogroup' : 'group'}
      // Focusable from script only: it takes focus when its last chip is removed.
      tabIndex={-1}
      {...rest}
      ref={rootRef}
      data-layout={layout ?? 'wrap'}
      {...densityAttribute(density)}
      aria-disabled={isDisabled || undefined}
      onKeyDown={(event) => {
        keyboard.onKeyDown(event);
        onKeyDown?.(event);
      }}
      onFocus={(event) => {
        keyboard.onFocus(event);
        onFocus?.(event);
      }}
      onPointerDown={(event) => {
        keyboard.onPointerDown();
        onPointerDown?.(event);
      }}
      // A press's focus stays on the chip it lands on, never the checked one (2026-10-15).
      onPointerDownCapture={selectionMode === 'single' ? notePointerDown : undefined}
      className={chipSetStyles({ layout }).root({ class: cn(classNames?.root, className) })}
    >
      <ChipSetDisabledContext value={isDisabled}>
        <ToggleGroupStateContext value={selectionMode === 'none' ? null : state}>
          {children}
        </ToggleGroupStateContext>
      </ChipSetDisabledContext>
    </div>
  );
}
