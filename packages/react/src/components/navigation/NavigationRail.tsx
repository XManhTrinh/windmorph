'use client';

import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';
import { mergeProps, useDialog, useModalOverlay, useObjectRef } from 'react-aria';
import { useOverlayTriggerState, type OverlayTriggerState } from 'react-stately';
import { useControlledState } from 'react-stately/useControlledState';
import { Overlay } from '../../primitives/Overlay';
import { usePresence } from '../../primitives/use-presence';
import { firstTabbable } from '../../utils/focus';
import { useCloseOnBack } from '../../utils/close-on-back';
import { cn } from '../../utils/cn';
import type { NavItemLayout } from './nav-item-styles';
import { DensityZeroButtons } from '../button/DensityZeroButtons';
import { NavItem, type NavItemProps } from './NavItem';
import { navigationRailStyles } from './navigation-styles';
import { onItemArrowKeys } from './use-item-arrow-keys';
import { useRailItemMorph } from './use-rail-item-morph';
import { mergeDataTokens } from '../../utils/merge-data-tokens';
import { useSteadyRef } from '../../utils/use-steady-ref';
import { withoutInputMethodKeys } from '../../utils/input-method';
import { useOpenSurface } from '../../utils/open-surface-store';
import { useNestedOverlayState } from '../../utils/overlay-nest';

/** Registered in utilities.css (96px); every rail inset is derived from it. */
const COLLAPSED_WIDTH_VAR = '--m3-rail-collapsed-width';
const DEFAULT_COLLAPSED_WIDTH = 96;
const EXPANDED_MIN = 220;
const EXPANDED_MAX = 360;

/**
 * The item chrome beside an expanded label: an item inset each side, (collapsed − 56) / 2,
 * plus 16px pill padding each side, the 24px icon and the 8px gap. 104px at 96px.
 */
function expandedChrome(el: HTMLElement) {
  const collapsed =
    Number.parseFloat(getComputedStyle(el).getPropertyValue(COLLAPSED_WIDTH_VAR)) ||
    DEFAULT_COLLAPSED_WIDTH;
  return collapsed - 56 + 64;
}

interface RailContextValue {
  layout: NavItemLayout;
  enterLabel: boolean;
  /** The expanded list's last current pill, which the next current item's pill slides from. */
  lastIndicatorRef?: RefObject<HTMLElement | null>;
  /** The modal rail collapses after an item is chosen. */
  onNavigate?: () => void;
}

const RailContext = createContext<RailContextValue | null>(null);

type Naming =
  | {
      /** Accessible name for the navigation rail. Required unless `aria-labelledby` is set. */
      'aria-label': string;
    }
  | {
      /** The id of the element that names the navigation rail. Required unless `aria-label` is set. */
      'aria-labelledby': string;
    };

export interface NavigationRailClassNames {
  /** The `<nav>` container, merged with `className`. */
  root?: string;
  /** The in-flow rail's scrolling column, which holds the 44px top inset. */
  body?: string;
  /** The content above the items (`header`). */
  header?: string;
  /** The list of items. */
  items?: string;
  /** The expanded modal rail's sheet. */
  sheet?: string;
  /** The scrim behind the expanded modal rail. */
  scrim?: string;
}

interface NavigationRailOwnProps {
  /** Whether the rail is expanded (controlled). */
  expanded?: boolean;
  /** Whether the rail starts expanded (uncontrolled). @default false */
  defaultExpanded?: boolean;
  /** Called when the rail expands or collapses. */
  onExpandedChange?: (expanded: boolean) => void;
  /**
   * Expand over the page as a modal sheet with a scrim instead of pushing content.
   * Pressing outside, Escape or choosing an item collapses it.
   * @default false
   */
  modal?: boolean;
  /**
   * With `modal`, Back collapses the expanded rail (the browser's Back button, Android's back
   * gesture, the iPhone's edge swipe), as Escape does; `false` leaves Back to the page. A rail
   * kept expanded after a Back takes the next Back once its history entry comes back, at the
   * next press, or key other than Escape; a Back before that leaves the page.
   * @default true
   */
  closeOnBack?: boolean;
  /**
   * With `modal`, show nothing while collapsed (the expanded rail slides in). `compact` does so
   * only below 600px wide, in CSS so the server's HTML is right: one rail then serves as the
   * rail on larger windows and as the drawer on a phone.
   * @default false
   */
  hideOnCollapse?: boolean | 'compact';
  /** Content above the items, e.g. a menu button and a FAB; a function receives the state. */
  header?: ReactNode | ((state: { expanded: boolean; toggle: () => void }) => ReactNode);
  /**
   * Align the items as a group to the top, or to the middle of the space below the header
   * (M3 recommends centre on tablets, within easier reach). The header stays at the top.
   * @default "top"
   */
  itemAlign?: 'top' | 'center';
  /** @deprecated Use `itemAlign`, its name since 0.2.9; this one goes in a later minor release. */
  itemAlignment?: 'top' | 'center';
  /** Draw a divider on the edge next to the content. @default false */
  divider?: boolean;
  /**
   * How the current item's pill moves to a newly chosen item. `expand` (M3: "the active
   * indicator expands from the center of the icon") grows it in place. `slide` moves it from
   * the previously chosen item on the fast spatial spring while the rail is expanded (in
   * place or modal), as in Google's Expressive showcase; an extension beyond the M3 spec.
   * The collapsed rail always expands, and reduced motion fades the pill in place.
   * @default "expand"
   */
  indicatorMotion?: 'expand' | 'slide';
  /** `NavigationRailItem` elements. */
  children: ReactNode;
  /** Classes for each part, by slot. */
  classNames?: NavigationRailClassNames;
}

export type NavigationRailProps = NavigationRailOwnProps &
  Naming &
  Omit<
    ComponentPropsWithRef<'nav'>,
    keyof NavigationRailOwnProps | 'aria-label' | 'aria-labelledby'
  >;

/**
 * Expanded width: the widest label on one line plus the item chrome, 220–360px (Compose).
 * Past 360px labels wrap. With `settle`, a width that comes from measuring rather than from
 * expanding (the rail mounting expanded, its font arriving, the rail coming into sight) is
 * taken at once: the rail never springs open from the 220px guess on a page's first paint.
 */
function useExpandedWidth(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  content: ReactNode,
  settle = false,
) {
  const [width, setWidth] = useState(EXPANDED_MIN);
  const mounted = useRef(false);
  useLayoutEffect(() => {
    const el = ref.current;
    const first = !mounted.current;
    mounted.current = true;
    if (!active || !el) return;
    const measure = (instant: boolean) => {
      const labels = [...el.querySelectorAll<HTMLElement>('[data-nav-label]')];
      // Labels wrap in a narrow rail; measure each one's text on one line, to the fraction of a
      // pixel (`scrollWidth` rounds, and a label 145.3px wide wrapped in 145px), rounded up.
      const range = el.ownerDocument.createRange();
      const widest = Math.max(
        0,
        ...labels.map((label) => {
          label.style.whiteSpace = 'nowrap';
          range.selectNodeContents(label);
          // A test environment's Range may have no layout (jsdom): `scrollWidth` alone there.
          const text =
            typeof range.getBoundingClientRect === 'function'
              ? range.getBoundingClientRect().width
              : 0;
          const natural = Math.ceil(Math.max(text, label.scrollWidth));
          label.style.whiteSpace = '';
          return natural;
        }),
      );
      const header = el.querySelector<HTMLElement>('[data-rail-header]');
      const headerWidth = header ? header.scrollWidth : 0;
      const chrome = expandedChrome(el);
      const next = Math.min(Math.max(widest + chrome, headerWidth, EXPANDED_MIN), EXPANDED_MAX);
      if (instant && settle) {
        // Applied with no transition, then the spring is back for the next expand or collapse.
        el.style.transitionProperty = 'none';
        el.style.setProperty('--m3-rail-width', `${next}px`);
        void el.offsetWidth;
        el.style.transitionProperty = '';
      }
      setWidth(next);
    };
    // Measured again each time the page's fonts finish loading: the rail usually mounts before
    // its font arrives, and the fallback font's labels are narrower, so they wrapped once it did.
    const fonts = document.fonts as FontFaceSet | undefined;
    const remeasure = () => {
      if (el.getClientRects().length > 0) measure(true);
    };
    fonts?.addEventListener('loadingdone', remeasure);
    // A rail out of sight (`display: none` above it, as a rail shown only on wider windows)
    // lays nothing out, so it's measured once it shows.
    if (el.getClientRects().length > 0 || typeof ResizeObserver === 'undefined') {
      measure(first);
      return () => fonts?.removeEventListener('loadingdone', remeasure);
    }
    const observer = new ResizeObserver(() => {
      if (el.getClientRects().length === 0) return;
      observer.disconnect();
      measure(true);
    });
    observer.observe(el);
    return () => {
      fonts?.removeEventListener('loadingdone', remeasure);
      observer.disconnect();
    };
  }, [ref, active, content, settle]);
  return width;
}

/**
 * Whether `ref` is still widening after it became `expanding` (or mounted expanding, as the
 * modal sheet grows from the collapsed width): from that render until its width transition
 * ends, and false at once when none runs (reduced motion, or a consumer width). Meanwhile the
 * rail keeps its labels on one line, so none wraps letter by letter in a rail that is still
 * narrow and no icon jumps; the rail's clipping hides what doesn't fit yet.
 */
function useWidening(ref: RefObject<HTMLElement | null>, expanding: boolean) {
  const [widening, setWidening] = useState(expanding);
  const [wasExpanding, setWasExpanding] = useState(expanding);
  if (expanding !== wasExpanding) {
    setWasExpanding(expanding);
    setWidening(expanding);
  }
  useLayoutEffect(() => {
    const el = ref.current;
    if (!widening || !el) return;
    // Reading the running transitions resolves this render's styles, starting the spring.
    const running =
      typeof el.getAnimations === 'function' &&
      el
        .getAnimations()
        .some(
          (animation) =>
            'transitionProperty' in animation && animation.transitionProperty === 'width',
        );
    if (!running) {
      setWidening(false);
      return;
    }
    // A later width (the measured one replacing the minimum) retargets the same spring.
    const done = (event: TransitionEvent) => {
      if (event.target === el && event.propertyName === 'width') setWidening(false);
    };
    el.addEventListener('transitionend', done);
    return () => el.removeEventListener('transitionend', done);
  }, [ref, widening]);
  return widening;
}

/**
 * M3 Expressive navigation rail: destinations along the start edge. Collapsed (96px) items
 * show the icon above the label; expanded (220–360px) they show it beside the label and
 * the rail's width springs open. With `modal`, the expanded rail opens over the page as a
 * sheet with a scrim, focusing its first interactive element. Put a menu button in
 * `header` to toggle `expanded`. Tab or the Up / Down arrows move between items, and
 * labels wrap rather than truncate.
 *
 * Icons stay on one line through the middle of the collapsed rail in both states. For a
 * different collapsed width, set `--m3-rail-collapsed-width` (e.g. the class
 * `[--m3-rail-collapsed-width:80px]`) rather than a `w-*` class; M3's widths are 96px
 * (Expressive) and 80px (baseline).
 *
 * @example
 * <NavigationRail aria-label="Main" header={({ toggle }) => <IconButton icon={<MenuIcon />} aria-label="Menu" onPress={toggle} />}>
 *   <NavigationRailItem href="/inbox" icon={<InboxIcon />} current>Inbox</NavigationRailItem>
 * </NavigationRail>
 */
export function NavigationRail({
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  modal = false,
  closeOnBack = true,
  hideOnCollapse = false,
  header,
  itemAlign: itemAlignProp,
  itemAlignment,
  divider = false,
  indicatorMotion = 'expand',
  children,
  classNames,
  className,
  style,
  ref,
  ...rest
}: NavigationRailProps) {
  const itemAlign = itemAlignProp ?? itemAlignment ?? 'top';
  const [isExpanded, setExpanded] = useControlledState(expanded, defaultExpanded, onExpandedChange);
  const toggle = () => setExpanded(!isExpanded);
  const inlineExpanded = isExpanded && !modal;
  const navRef = useObjectRef(ref);
  const rootRef = useSteadyRef(navRef);
  const lastIndicatorRef = useRef<HTMLElement>(null);
  const slide = indicatorMotion === 'slide';
  const width = useExpandedWidth(rootRef, inlineExpanded, children, true);
  const widening = useWidening(rootRef, inlineExpanded);
  // Labels fade in at their new place once the rail has changed mode (not on first render).
  const [mode, setMode] = useState(inlineExpanded);
  const [modeChanged, setModeChanged] = useState(false);
  const captureItems = useRailItemMorph(rootRef, mode);
  if (mode !== inlineExpanded) {
    // The DOM still shows the old layout: note where each item's icon is.
    captureItems();
    setMode(inlineExpanded);
    setModeChanged(true);
  }

  const styles = navigationRailStyles({
    expanded: inlineExpanded,
    itemAlignment: itemAlign,
    divider,
    slidingIndicator: slide && inlineExpanded,
    hiddenOnCompact: modal && hideOnCollapse === 'compact',
  });
  const headerContent =
    typeof header === 'function' ? header({ expanded: isExpanded, toggle }) : header;
  const showInline = !(modal && hideOnCollapse === true);

  return (
    <>
      {showInline && (
        <nav
          {...rest}
          ref={navRef}
          style={
            {
              '--m3-rail-width': inlineExpanded ? `${width}px` : `var(${COLLAPSED_WIDTH_VAR})`,
              ...style,
            } as CSSProperties
          }
          data-tokens={mergeDataTokens('md-comp-nav-rail', rest)}
          data-expanded={inlineExpanded || undefined}
          data-widening={widening || undefined}
          className={styles.root({ class: cn(classNames?.root, className) })}
        >
          <div className={styles.body({ class: classNames?.body })}>
            {headerContent != null && (
              <div data-rail-header="" className={styles.header({ class: classNames?.header })}>
                <DensityZeroButtons>{headerContent}</DensityZeroButtons>
              </div>
            )}
            <div
              data-item-align={itemAlign}
              // The attribute's old name, kept as a styling hook until a later minor release.
              data-item-alignment={itemAlign}
              onKeyDown={onItemArrowKeys('vertical')}
              className={styles.items({ class: classNames?.items })}
            >
              <RailContext
                value={{
                  layout: inlineExpanded ? 'rail-start' : 'rail-top',
                  enterLabel: modeChanged,
                  ...(slide && inlineExpanded && { lastIndicatorRef }),
                }}
              >
                {children}
              </RailContext>
            </div>
          </div>
        </nav>
      )}
      {modal && (
        <ModalRail
          open={isExpanded}
          onClose={() => setExpanded(false)}
          closeOnBack={closeOnBack}
          header={headerContent}
          naming={rest as Naming}
          slide={hideOnCollapse !== false}
          itemAlign={itemAlign}
          slidingIndicator={slide}
          railRef={rootRef}
          classNames={classNames}
        >
          {children}
        </ModalRail>
      )}
    </>
  );
}

/** The sheet's exit transitions; whichever runs marks the end of its exit. */
const SHEET_EXIT_PROPERTIES = ['width', 'translate', 'opacity'] as const;

function ModalRail({
  open,
  onClose,
  closeOnBack,
  header,
  naming,
  slide,
  itemAlign,
  slidingIndicator,
  railRef,
  classNames,
  children,
}: {
  open: boolean;
  onClose: () => void;
  closeOnBack: boolean;
  header: ReactNode;
  naming: Naming;
  slide: boolean;
  itemAlign: 'top' | 'center';
  /** `indicatorMotion="slide"`: the pill slides between items. */
  slidingIndicator: boolean;
  railRef: RefObject<HTMLElement | null>;
  classNames?: NavigationRailClassNames;
  children: ReactNode;
}) {
  const state = useOverlayTriggerState({
    isOpen: open,
    onOpenChange: (isOpen) => {
      if (!isOpen) onClose();
    },
  });
  // Presence ends with the sheet's own motion, not the scrim's shorter fade, which removed
  // the sheet mid-spring inside the collapsed rail (2026-10-15). Width when it shrinks back,
  // translate when it slides out, opacity under reduced motion.
  const { isPresent, isExiting, exitProps } = usePresence(open, SHEET_EXIT_PROPERTIES);
  useCloseOnBack({ open: open && !isExiting, onClose, enabled: closeOnBack });
  if (!isPresent) return null;
  return (
    <Overlay exiting={isExiting} modal>
      <ModalSheet
        state={state}
        isExiting={isExiting}
        exitProps={exitProps}
        header={header}
        naming={naming}
        slide={slide}
        itemAlign={itemAlign}
        slidingIndicator={slidingIndicator}
        railRef={railRef}
        classNames={classNames}
      >
        {children}
      </ModalSheet>
    </Overlay>
  );
}

function ModalSheet({
  state,
  isExiting,
  exitProps,
  header,
  naming,
  slide,
  itemAlign,
  slidingIndicator,
  railRef,
  classNames,
  children,
}: {
  state: OverlayTriggerState;
  isExiting: boolean;
  exitProps: ReturnType<typeof usePresence>['exitProps'];
  header: ReactNode;
  naming: Naming;
  slide: boolean;
  itemAlign: 'top' | 'center';
  /** `indicatorMotion="slide"`: the pill slides between items. */
  slidingIndicator: boolean;
  railRef: RefObject<HTMLElement | null>;
  classNames?: NavigationRailClassNames;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const lastIndicatorRef = useRef<HTMLElement>(null);
  const { modalProps, underlayProps } = useModalOverlay(
    { isDismissable: !isExiting },
    useNestedOverlayState(state),
    ref,
  );
  useOpenSurface('modal', ref);
  const { dialogProps } = useDialog(naming, ref);
  // The sheet is portalled out of the rail, so it can't inherit a collapsed width set on the
  // rail itself. Copy it before the width is measured and the sheet first paints.
  useLayoutEffect(() => {
    const rail = railRef.current;
    if (!rail || !ref.current) return;
    ref.current.style.setProperty(
      COLLAPSED_WIDTH_VAR,
      getComputedStyle(rail).getPropertyValue(COLLAPSED_WIDTH_VAR),
    );
  }, [railRef]);
  // M3: initial focus lands on the first interactive item, whether it's the menu button,
  // the FAB or the first destination (useDialog would otherwise focus the sheet itself).
  useLayoutEffect(() => {
    if (!ref.current) return;
    firstTabbable(ref.current, (el) => el.getAttribute('aria-disabled') === 'true')?.focus();
  }, []);
  const width = useExpandedWidth(ref, true, children);
  const widening = useWidening(ref, true);
  const styles = navigationRailStyles({
    expanded: true,
    sheetEntry: slide ? 'slide' : 'grow',
    itemAlignment: itemAlign,
    slidingIndicator,
  });
  const exiting = isExiting || undefined;
  return (
    <>
      <div
        {...underlayProps}
        aria-hidden="true"
        data-exiting={exiting}
        className={styles.scrim({ class: classNames?.scrim })}
      />
      <div
        {...mergeProps(withoutInputMethodKeys(modalProps), dialogProps, exitProps)}
        ref={ref}
        data-tokens="md-comp-nav-rail"
        data-modal=""
        data-exiting={exiting}
        data-widening={widening || undefined}
        style={{ '--m3-rail-width': `${width}px` } as CSSProperties}
        className={styles.sheet({ class: classNames?.sheet })}
      >
        {header != null && (
          <div data-rail-header="" className={styles.header({ class: classNames?.header })}>
            <DensityZeroButtons>{header}</DensityZeroButtons>
          </div>
        )}
        <nav
          aria-label={'aria-label' in naming ? naming['aria-label'] : undefined}
          aria-labelledby={'aria-labelledby' in naming ? naming['aria-labelledby'] : undefined}
          data-item-align={itemAlign}
          // The attribute's old name, kept as a styling hook until a later minor release.
          data-item-alignment={itemAlign}
          onKeyDown={onItemArrowKeys('vertical')}
          className={styles.items({ class: classNames?.items })}
        >
          <RailContext
            value={{
              layout: 'rail-start',
              enterLabel: false,
              ...(slidingIndicator && { lastIndicatorRef }),
              onNavigate: state.close,
            }}
          >
            {children}
          </RailContext>
        </nav>
      </div>
    </>
  );
}

export type NavigationRailItemProps = NavItemProps;

/** What {@link useNavigationRail} reports about the rail around a component. */
export interface NavigationRailState {
  /** Whether the rail shows its labels beside the icons (expanded, or the modal sheet). */
  expanded: boolean;
  /** Whether this is the rail's modal sheet. */
  modal: boolean;
  /** Collapses the modal sheet; does nothing in the rail itself. */
  close: () => void;
}

/**
 * The rail around a component, for a custom destination that sits in a {@link NavigationRail}
 * beside its items and changes with it. Throws outside a rail.
 */
export function useNavigationRail(): NavigationRailState {
  const rail = useContext(RailContext);
  if (!rail) throw new Error('useNavigationRail must be used inside a NavigationRail');
  return {
    expanded: rail.layout === 'rail-start',
    modal: rail.onNavigate !== undefined,
    close: () => rail.onNavigate?.(),
  };
}

/** A destination in a {@link NavigationRail}: a link (`href` or `render`) or a button. */
export function NavigationRailItem({ onPress, ...props }: NavigationRailItemProps) {
  const rail = useContext(RailContext);
  if (!rail) throw new Error('NavigationRailItem must be rendered inside a NavigationRail');
  return (
    <NavItem
      {...(props as NavItemProps)}
      layout={rail.layout}
      enterLabel={rail.enterLabel}
      {...(rail.lastIndicatorRef && { lastIndicatorRef: rail.lastIndicatorRef })}
      onPress={(event) => {
        onPress?.(event);
        rail.onNavigate?.();
      }}
    />
  );
}
