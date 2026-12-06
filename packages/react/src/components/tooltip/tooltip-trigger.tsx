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
  useEffect,
  useMemo,
  useRef,
  type DOMAttributes,
  type FocusEvent,
  type ReactNode,
} from 'react';
import { mergeProps, useLongPress, useTooltipTrigger } from 'react-aria';
import { useTooltipTriggerState } from 'react-stately';
import { RichContext, TooltipContext } from '../../primitives/TooltipTriggerContext';
import {
  TriggerContext,
  useTriggerProps,
  type TriggerContextValue,
} from '../../primitives/TriggerContext';
import { isInitialFocus } from '../../utils/initial-focus';
import { TooltipPlacementContext, type TooltipPlacement } from './tooltip-placement';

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
 * The spec's touch trigger: "tap and hold the element on mobile". A touch long press opens
 * the tooltip (without pressing the button), and it closes 1.5s after the finger lifts.
 */
export function useTouchLongPress(
  open: () => void,
  close: () => void,
  isDisabled: boolean | undefined,
): DOMAttributes<HTMLElement> {
  const release = useRef<(() => void) | null>(null);
  useEffect(
    () => () => {
      if (release.current) window.removeEventListener('pointerup', release.current);
    },
    [],
  );
  const { longPressProps } = useLongPress({
    isDisabled,
    pointerType: 'touch',
    onLongPress: () => {
      open();
      if (release.current) window.removeEventListener('pointerup', release.current);
      const onRelease = () => {
        release.current = null;
        close();
      };
      release.current = onRelease;
      window.addEventListener('pointerup', onRelease, { once: true });
    },
  });
  // Only the pointer side: its keyboard handling would compete with the trigger's own.
  return { onPointerDown: longPressProps.onPointerDown };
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

/* ------------------------------------------------------------------ Plain */

export interface TooltipTriggerProps {
  /** The trigger (a library button or anything reading `TriggerContext`), then a `<Tooltip>`. */
  children: ReactNode;
  /** Milliseconds of hover before showing (Compose shows at once). @default 0 */
  openDelay?: number;
  /** @deprecated Use `openDelay`, its name since 0.2.9; this one goes in a later minor release. */
  delay?: number;
  /** Milliseconds before hiding after the pointer leaves or a touch lifts (the spec's 1.5s). @default 1500 */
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
 * pointer is over it and for 1.5s after it leaves, and Escape hides it.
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
  closeDelay = CLOSE_DELAY,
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
    delay: openDelay ?? delay ?? 0,
    closeDelay,
    isDisabled: disabled,
    isOpen: open,
    defaultOpen,
    onOpenChange,
  };
  const state = useTooltipTriggerState(options);
  const triggerRef = useRef<HTMLElement>(null);
  const { triggerProps, tooltipProps } = useTooltipTrigger(options, state, triggerRef);
  const longPressProps = useTouchLongPress(
    () => state.open(true),
    () => state.close(),
    disabled,
  );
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
