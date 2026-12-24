'use client';

import { cubicBezier, useReducedMotion } from 'motion/react';
import { useEffect, useState, type RefObject } from 'react';
import { hasVisibleFocusWithin } from '../../utils/focus-visible';
import { useRefChanges } from '../../utils/use-ref-changes';
import { useSteadyRef } from '../../utils/use-steady-ref';

/** How a top app bar responds to the content scrolling under it (Compose's scroll behaviours). */
export type TopAppBarScrollBehavior = 'pinned' | 'enter-always' | 'exit-until-collapsed';

/** Compose's `TopTitleAlphaEasing` for the collapsed title of a two-row bar. */
const topTitleAlpha = cubicBezier(0.8, 0, 0.8, 0.15);
/** Compose's `FastOutLinearInEasing`, used to blend the container colour. */
const fastOutLinearIn = cubicBezier(0.4, 0, 1, 1);

interface AppBarScrollOptions {
  behavior: TopAppBarScrollBehavior | undefined;
  rootRef: RefObject<HTMLElement | null>;
  /** The part of the bar that collapses: the expanded row, or the whole single-row bar. */
  collapsibleRef: RefObject<HTMLElement | null>;
  scrollRef?: RefObject<HTMLElement | null>;
  twoRows: boolean;
}

export interface AppBarScrollState {
  /** Content is scrolled under the bar. */
  scrolled: boolean;
  /** A two-row bar is more than half collapsed (its collapsed title is the one announced). */
  collapsed: boolean;
}

/**
 * Ports Compose's top app bar scroll behaviours to page scrolling. The bar's offset
 * (Compose's `heightOffset`, 0 down to minus the collapsible height) is written to
 * `--m3-app-bar-offset`, which the sticky bar uses as its `top`, so the bar moves without
 * changing its layout height and the content below never shifts. Colour and title alphas
 * are written as custom properties too, so scrolling causes no React renders.
 *
 * - `pinned`: the bar stays; only its colour responds, switching once content is under it
 *   (a two-row bar too, keeping its expanded title).
 * - `enter-always`: scrolling down hides the bar, any scroll up brings it back. A two-row
 *   bar first collapses to its top row, which then hides and comes back on scroll up, but
 *   stays small until the page is back at the top (M3).
 * - `exit-until-collapsed`: scrolling down collapses it; it expands only near the top.
 *
 * Under reduced motion an `enter-always` bar never leaves the screen, like a navigation bar
 * that hides on scroll (architecture §6): a single-row bar stays put and a two-row bar only
 * collapses with the scroll, as `exit-until-collapsed` does.
 *
 * A bar scrolled fully off screen is `inert`, so Tab skips its hidden controls and screen
 * readers leave them out; it's restored as the bar comes back. While keyboard focus is in
 * the bar it stays on screen (M3: people should "maintain access to app bar actions when
 * the content is scrolled"; WCAG 2.4.11 Focus Not Obscured), and focusing a partly hidden
 * bar brings it back. Other focus in it (an action pressed with a pointer) doesn't hold it on
 * screen, but the bar isn't made `inert` until focus leaves it, so that focus never drops to
 * the page, as in a navigation bar that hides on scroll.
 */
export function useAppBarScroll({
  behavior: requested,
  rootRef: barRef,
  collapsibleRef: partRef,
  scrollRef,
  twoRows,
}: AppBarScrollOptions): AppBarScrollState {
  const [state, setState] = useState<AppBarScrollState>({ scrolled: false, collapsed: false });
  // The offset is kept here: another ref of the app's would bring a hidden bar back.
  const rootRef = useSteadyRef(barRef);
  const collapsibleRef = useSteadyRef(partRef);
  const scrollerChanges = useRefChanges(scrollRef);
  const reducedMotion = useReducedMotion() ?? false;
  const behavior: TopAppBarScrollBehavior | undefined =
    requested === 'enter-always' && reducedMotion
      ? twoRows
        ? 'exit-until-collapsed'
        : 'pinned'
      : requested;

  useEffect(() => {
    const root = rootRef.current;
    if (!behavior || !root) return;
    const scroller = scrollRef?.current;
    const target: HTMLElement | Window = scroller ?? window;
    const position = () => Math.max(0, scroller ? scroller.scrollTop : window.scrollY);

    let last = position();
    let offset = 0;
    /** A two-row `enter-always` bar's top-row offset: 0 (shown) to minus its height. */
    let hide = 0;
    let frame = 0;
    let current: AppBarScrollState | undefined;
    let isInert = false;
    let inertFrame = 0;

    const syncInert = () => {
      const height = root.offsetHeight;
      const offScreen = height > 0 && -offset >= height - 0.5;
      const inert = offScreen && !root.contains(document.activeElement);
      if (inert !== isInert) {
        isInert = inert;
        root.toggleAttribute('inert', inert);
      }
    };

    const update = () => {
      frame = 0;
      const scroll = position();
      const previous = last;
      last = scroll;
      // The collapsible height, measured each time so wrapped titles and resizes count.
      const limit = collapsibleRef.current?.offsetHeight ?? 0;
      const focused = hasVisibleFocusWithin(root);
      let collapse = 0;
      if (behavior === 'pinned') {
        offset = 0;
      } else if (twoRows) {
        // The expanded row collapses with the scroll and expands only near the top.
        collapse = -Math.min(scroll, limit);
        if (behavior === 'enter-always') {
          // Past that, the top row follows each scroll delta: hidden going down, back going up.
          const rowHeight = root.offsetHeight - limit;
          const beyond = Math.max(scroll, limit) - Math.max(previous, limit);
          hide = focused ? 0 : Math.min(0, Math.max(-rowHeight, hide - beyond));
        }
        offset = collapse + hide;
      } else if (behavior === 'enter-always') {
        offset = focused ? 0 : Math.min(0, Math.max(-limit, offset - (scroll - previous)));
      } else {
        // A single-row bar collapses away entirely; a two-row bar keeps its top row.
        offset = focused && !twoRows ? 0 : -Math.min(scroll, limit);
      }
      const fraction = limit > 0 ? -(twoRows ? collapse : offset) / limit : 0;

      root.style.setProperty('--m3-app-bar-offset', `${offset}px`);
      // How far the expanded row has slid up under the top row: it's clipped there, as
      // Compose clips the expanded title to the shrinking bar, so it never shows through a
      // see-through top row (`scrolledColor="transparent"`).
      if (twoRows) root.style.setProperty('--m3-app-bar-collapse', `${-collapse}px`);
      syncInert();
      // A pinned bar never collapses, so a two-row one fills like a single row (M3: app bars
      // "fill with a contrasting color on scroll").
      if (twoRows && behavior !== 'pinned') {
        root.style.setProperty('--m3-app-bar-scrolled', `${fastOutLinearIn(fraction) * 100}%`);
        root.style.setProperty('--m3-app-bar-top-alpha', String(topTitleAlpha(fraction)));
        root.style.setProperty('--m3-app-bar-bottom-alpha', String(1 - fraction));
      } else {
        root.style.setProperty('--m3-app-bar-scrolled', scroll > 0 ? '100%' : '0%');
        if (twoRows) {
          root.style.setProperty('--m3-app-bar-top-alpha', '0');
          root.style.setProperty('--m3-app-bar-bottom-alpha', '1');
        }
      }
      const next = { scrolled: scroll > 0, collapsed: twoRows && fraction >= 0.5 };
      if (next.scrolled !== current?.scrolled || next.collapsed !== current.collapsed) {
        current = next;
        // The first look, at mount or at another scroll container, may find nothing changed.
        setState((shown) =>
          shown.scrolled === next.scrolled && shown.collapsed === next.collapsed ? shown : next,
        );
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onFocusOut = () => {
      cancelAnimationFrame(inertFrame);
      inertFrame = requestAnimationFrame(syncInert);
    };

    update();
    target.addEventListener('scroll', onScroll, { passive: true });
    // Keyboard focus landing in a partly hidden bar brings it back.
    root.addEventListener('focusin', onScroll);
    // Focus leaving a hidden bar makes it inert then.
    root.addEventListener('focusout', onFocusOut);
    return () => {
      target.removeEventListener('scroll', onScroll);
      root.removeEventListener('focusin', onScroll);
      root.removeEventListener('focusout', onFocusOut);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(inertFrame);
      if (isInert) root.removeAttribute('inert');
      for (const name of [
        '--m3-app-bar-offset',
        '--m3-app-bar-collapse',
        '--m3-app-bar-scrolled',
        '--m3-app-bar-top-alpha',
        '--m3-app-bar-bottom-alpha',
      ])
        root.style.removeProperty(name);
    };
  }, [behavior, rootRef, collapsibleRef, scrollRef, scrollerChanges, twoRows]);

  return behavior ? state : { scrolled: false, collapsed: false };
}
