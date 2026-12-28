'use client';

/*
 * The trigger side of the tooltips: the state, the trigger's props and the contexts the
 * tooltips read. It holds none of the tooltip's own rendering (positioning, the overlay, the
 * motion), so components that show a tooltip only on hover or focus (`IconButton`, `Fab`,
 * `Toolbar`'s FAB, the pickers) import this and load the tooltip itself on demand
 * (`LazyTooltip`).
 */

import {
  Children,
  isValidElement,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  type DOMAttributes,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { mergeProps, useTooltipTrigger } from 'react-aria';
import { useTooltipTriggerState, type TooltipTriggerState } from 'react-stately';
import { RichContext, TooltipContext } from '../../primitives/TooltipTriggerContext';
import {
  TriggerContext,
  useTriggerProps,
  type TriggerContextValue,
} from '../../primitives/TriggerContext';
import { isInitialFocus } from '../../utils/initial-focus';
import { TooltipPlacementContext, type TooltipPlacement } from './tooltip-placement';
import { useTooltipDelays } from './tooltip-delay-context';
import { useTouchHold } from './use-touch-hold';

export {
  RichContext,
  TooltipContext,
  type RichContextValue,
  type TooltipContextValue,
} from '../../primitives/TooltipTriggerContext';

/**
 * The spec: 4px from an anchor with a visual boundary (a button), 8px from one without (text).
 * A caret (8px) sits in the gap.
 */
export const DEFAULT_OFFSET = 4;

/** "Both plain and rich tooltips disappear 1.5 seconds after navigating away." */
export const CLOSE_DELAY = 1500;

/**
 * The least a pointer leaving waits before the tooltip hides, whatever `closeDelay` says: the
 * time to cross the 4px (12px with the caret) onto the tooltip, which keeps it open while
 * hovered (WCAG 1.4.13, hoverable). Escape and focus leaving still close at once.
 */
export const MIN_CLOSE_DELAY = 100;

/**
 * A trigger's delays for React Aria: its own props, then the nearest `TooltipProvider`'s, then
 * the defaults (0 and the spec's 1.5s); the close delay is at least {@link MIN_CLOSE_DELAY}.
 */
export function useResolvedDelays(
  openDelay: number | undefined,
  delay: number | undefined,
  closeDelay: number | undefined,
): { delay: number; closeDelay: number } {
  const provided = useTooltipDelays();
  return {
    delay: openDelay ?? delay ?? provided.openDelay ?? 0,
    closeDelay: Math.max(MIN_CLOSE_DELAY, closeDelay ?? provided.closeDelay ?? CLOSE_DELAY),
  };
}

/**
 * A tooltip's state and its touch trigger, shared by the plain and the transient rich tooltip.
 *
 * Touch, the spec's "tap and hold the element on mobile": a long press opens the tooltip
 * (without pressing the button), and it closes 1.5s after the finger lifts, or the browser takes
 * the touch over (a scroll), on a timer of its own: the trigger's `closeDelay` (or an app's
 * shorter one) is the pointer's. Hover or focus holding the tooltip open ends that timer, so it
 * never closes under a pointer or takes focus with it (WCAG 1.4.13; 2026-12-24).
 *
 * The rest is React Stately's, but for the wait before a tooltip shows (2026-12-24): a pointer
 * that leaves first ends it, so the next hover waits `openDelay` again (it opened at once within
 * `closeDelay`), and so does the trigger unmounting (its `onOpenChange` was still called). A
 * trigger that unmounts with its tooltip open closes it, without a word to the app: React
 * Stately starts its cool-down only on a close, so the page's next tooltip, however much later,
 * opened at once.
 */
export function useTooltipState(
  options: Parameters<typeof useTooltipTriggerState>[0] & { isDisabled?: boolean },
): [state: TooltipTriggerState, longPressProps: DOMAttributes<HTMLElement>] {
  const { onOpenChange } = options;
  const unmounting = useRef(false);
  const inner = useTooltipTriggerState({
    ...options,
    onOpenChange: (open) => {
      if (!unmounting.current) onOpenChange?.(open);
    },
  });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Whether the wait running, one for the page, is this trigger's.
  const waiting = useRef(false);
  // Whether this trigger opened the tooltip (not `defaultOpen` or the app's `open`).
  const opened = useRef(false);
  const latest = useRef(inner);
  useLayoutEffect(() => {
    latest.current = inner;
    if (inner.isOpen) waiting.current = false;
  });
  const stopTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  // A layout effect: a tooltip opening in the same commit (focus moved to another trigger as
  // this one left) opens after this, so its own warm-up is the one that stays.
  useLayoutEffect(() => {
    unmounting.current = false;
    return () => {
      unmounting.current = true;
      if (timer.current) clearTimeout(timer.current);
      if (waiting.current || (opened.current && latest.current.isOpen)) latest.current.close(true);
    };
  }, []);

  const state: TooltipTriggerState = {
    ...inner,
    open: (immediate) => {
      stopTimer();
      waiting.current = !immediate && !inner.isOpen;
      opened.current = true;
      inner.open(immediate);
    },
    close: (immediate) => {
      waiting.current = false;
      opened.current = false;
      inner.close(immediate || !inner.isOpen);
    },
  };
  const onPointerDown = useTouchHold({
    disabled: options.isDisabled,
    onHold: () => {
      state.open(true);
    },
    onLift: () => {
      stopTimer();
      timer.current = setTimeout(() => {
        timer.current = null;
        state.close(true);
      }, CLOSE_DELAY);
    },
  });
  return [state, { onPointerDown }];
}

/**
 * React Aria's trigger props, minus the tooltip on a surface's initial focus
 * (`focusInitially`): React Aria opens it on any keyboard-modality focus.
 */
function withoutInitialFocus<T extends DOMAttributes<HTMLElement>>(triggerProps: T): T {
  const { onFocus } = triggerProps;
  if (!onFocus) return triggerProps;
  return {
    ...triggerProps,
    onFocus: (event: FocusEvent<HTMLElement>) => {
      if (!isInitialFocus(event.currentTarget)) onFocus(event);
    },
  };
}

/**
 * React Aria's trigger props, minus closing the tooltip on a press that does nothing: a held button
 * (soft-disabled or pending) keeps the tooltip that says why until the pointer leaves, as it does
 * through its keys. Merge the long press in after it, which every trigger keeps.
 */
export function keptOnHeldPress<T extends DOMAttributes<HTMLElement>>(triggerProps: T): T {
  const { onPointerDown } = triggerProps;
  if (!onPointerDown) return triggerProps;
  return {
    ...triggerProps,
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.currentTarget.getAttribute('aria-disabled') !== 'true') onPointerDown(event);
    },
  };
}

/* ------------------------------------------------------------------ Plain */

export interface TooltipTriggerProps {
  /** The trigger (a library button or anything reading `TriggerContext`), then a `<Tooltip>`. */
  children: ReactNode;
  /**
   * Milliseconds of hover before showing (Compose shows at once). Wins over a
   * {@link TooltipProvider}'s. Keyboard focus always shows it at once.
   * @default the nearest `TooltipProvider`'s, or 0
   */
  openDelay?: number;
  /** @deprecated Use `openDelay`, its name since 0.2.9; this one goes in a later minor release. */
  delay?: number;
  /**
   * Milliseconds before hiding after the pointer leaves (the spec's 1.5s). Wins over a
   * {@link TooltipProvider}'s. At least 100, whatever is set (0 is read as 100), so the pointer
   * can move onto the tooltip and keep it open (WCAG 1.4.13). Escape and focus leaving close
   * at once; a touch long press closes 1.5s after the finger lifts, whatever this says.
   * @default the nearest `TooltipProvider`'s, or 1500
   */
  closeDelay?: number;
  /**
   * Side of the anchor the tooltip prefers; it flips when there's no room. Inside a
   * `TooltipPlacementContext`, the context's side is the default (`"bottom"` in app bars).
   * @default "top", or "bottom" in app bars
   */
  placement?: TooltipPlacement;
  /** Distance from the anchor in px: 4 for an anchor with a visual boundary, 8 for text. @default 4 */
  offset?: number;
  /** Never show the tooltip. @default false */
  disabled?: boolean;
  /** Whether the tooltip is shown (controlled). */
  open?: boolean;
  /** Whether the tooltip starts shown when uncontrolled. @default false */
  defaultOpen?: boolean;
  /** Called when the tooltip shows or hides. */
  onOpenChange?: (open: boolean) => void;
}

/**
 * Shows a plain {@link Tooltip} while its trigger is hovered or keyboard-focused, or after a
 * touch long press. The tooltip describes the trigger (`aria-describedby`), stays while the
 * pointer is over it and for 1.5s after it leaves, and Escape hides it. A
 * {@link TooltipProvider} sets the delays of every tooltip below it.
 *
 * @example
 * <TooltipTrigger>
 *   <IconButton icon={<StarIcon />} aria-label="Favourite" />
 *   <Tooltip>Add to favourites</Tooltip>
 * </TooltipTrigger>
 */
export function TooltipTrigger({
  children,
  openDelay,
  delay,
  closeDelay,
  placement: placementProp,
  offset = DEFAULT_OFFSET,
  disabled,
  open,
  defaultOpen,
  onOpenChange,
}: TooltipTriggerProps) {
  const contextPlacement = useContext(TooltipPlacementContext);
  const placement = placementProp ?? contextPlacement ?? 'top';
  const options = {
    ...useResolvedDelays(openDelay, delay, closeDelay),
    isDisabled: disabled,
    isOpen: open,
    defaultOpen,
    onOpenChange,
  };
  const [state, longPressProps] = useTooltipState(options);
  const triggerRef = useRef<HTMLElement>(null);
  const { triggerProps: ariaProps, tooltipProps } = useTooltipTrigger(options, state, triggerRef);
  const triggerProps = keptOnHeldPress(ariaProps);
  const [trigger, ...tooltip] = Children.toArray(children);
  const triggerValue = useTriggerProps({
    // A tooltip that only repeats the trigger's name (an icon button's label) stays closed on a
    // dialog's or sheet's initial focus, so it never takes the Escape that should close the
    // surface; a tooltip that describes its trigger still opens, for its description.
    ...(mergeProps(
      repeatsName(trigger) ? withoutInitialFocus(triggerProps) : triggerProps,
      longPressProps,
    ) as TriggerContextValue),
    ref: triggerRef,
  });
  return (
    <TooltipContext value={{ state, triggerRef, tooltipProps, placement, offset }}>
      <TriggerContext value={triggerValue}>{trigger}</TriggerContext>
      {tooltip}
    </TooltipContext>
  );
}

/** Whether a trigger is a built-in tooltip's, which repeats its name ({@link WithoutDescription}). */
function repeatsName(trigger: ReturnType<typeof Children.toArray>[number] | undefined): boolean {
  return isValidElement(trigger) && trigger.type === WithoutDescription;
}

/* ------------------------------------------------------------------- Both */

/**
 * Whether the caller is inside a `TooltipTrigger` or `RichTooltipTrigger`, so its trigger
 * already has a tooltip. Icon buttons, which show their label as a tooltip by default, use
 * it to step aside for a tooltip the app wrapped them in. Overlays reset both contexts, so
 * the buttons of a dialog or sheet opened from inside a trigger keep their own tooltips.
 */
export function useInTooltipTrigger(): boolean {
  const plain = useContext(TooltipContext);
  const rich = useContext(RichContext);
  return plain !== null || rich !== null;
}

/**
 * For a built-in tooltip that repeats its trigger's accessible name (an icon button's or a
 * FAB's label): the tooltip isn't linked as a description, or screen readers would announce
 * the name twice ("Search, button, Search"). The tooltip still shows; only the enclosing
 * trigger's `aria-describedby` is dropped (2026-10-13; FABs 2026-10-15). A tooltip that
 * says something else than the name keeps describing its trigger.
 */
export function WithoutDescription({ children }: { children: ReactNode }) {
  const trigger = useContext(TriggerContext);
  const value = useMemo(() => {
    if (!trigger) return null;
    const own: Record<string, unknown> = { ...trigger };
    delete own['aria-describedby'];
    return own as TriggerContextValue;
  }, [trigger]);
  return <TriggerContext value={value}>{children}</TriggerContext>;
}
