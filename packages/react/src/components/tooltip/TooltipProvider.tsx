'use client';

import { createContext, use, useMemo, type ReactNode } from 'react';

export interface TooltipProviderProps {
  /**
   * Milliseconds of hover before a tooltip shows, for every tooltip below. Once one has shown,
   * the next opens at once until 500ms (or `closeDelay`, when longer) after the last one
   * closed. Keyboard focus always opens at once. Left out, the nearest provider's, or 0.
   */
  openDelay?: number;
  /**
   * Milliseconds before a tooltip hides after the pointer leaves it or its trigger, for every
   * tooltip below. A pointer leaving waits at least 100ms whatever this says, so it can move
   * onto the tooltip and keep it open (WCAG 1.4.13): 0 is read as 100. Escape and focus moving
   * away still close at once, and a touch long press keeps its 1500ms after the finger lifts.
   * Left out, the nearest provider's, or 1500 (the spec's 1.5s).
   */
  closeDelay?: number;
  children?: ReactNode;
}

/** The delays set above a trigger; a value left out is the trigger's default. */
export interface TooltipDelays {
  openDelay?: number | undefined;
  closeDelay?: number | undefined;
}

const TooltipDelayContext = createContext<TooltipDelays>({});

/** The delays the nearest {@link TooltipProvider}s set, each value from the nearest that sets it. */
export function useTooltipDelays(): TooltipDelays {
  return use(TooltipDelayContext);
}

/**
 * Sets how long every tooltip below waits to show and to hide: the app's own `TooltipTrigger`s
 * and `RichTooltipTrigger`s, and the tooltips the components show themselves (an icon button's
 * or a FAB's label, the pickers' buttons, Windmorph Pro's). A trigger's own `openDelay` or
 * `closeDelay` wins. A provider inside another sets its part of the page; each value it leaves
 * out comes from the one outside. Without one, tooltips show at once and hide 1.5s after the
 * pointer leaves, as M3 has them.
 *
 * ```tsx
 * <ThemeProvider>
 *   <TooltipProvider openDelay={300} closeDelay={500}>
 *     {children}
 *   </TooltipProvider>
 * </ThemeProvider>
 * ```
 */
export function TooltipProvider({ openDelay, closeDelay, children }: TooltipProviderProps) {
  const outer = use(TooltipDelayContext);
  const outerOpen = outer.openDelay;
  const outerClose = outer.closeDelay;
  const value = useMemo(
    () => ({ openDelay: openDelay ?? outerOpen, closeDelay: closeDelay ?? outerClose }),
    [openDelay, closeDelay, outerOpen, outerClose],
  );
  return <TooltipDelayContext value={value}>{children}</TooltipDelayContext>;
}
