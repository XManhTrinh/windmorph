'use client';

import {
  Children,
  useContext,
  useEffect,
  useId,
  useRef,
  type CSSProperties,
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';
import {
  mergeProps,
  useInteractOutside,
  useObjectRef,
  useOverlayPosition,
  useOverlayTrigger,
  usePopover,
  useTooltip,
  useTooltipTrigger,
  type Placement,
} from 'react-aria';
import { useOverlayTriggerState, type OverlayTriggerState } from 'react-stately';
import { Overlay } from '../../primitives/Overlay';
import {
  TriggerContext,
  useTriggerProps,
  type TriggerContextValue,
} from '../../primitives/TriggerContext';
import { usePresence } from '../../primitives/use-presence';
import { hasOpenPopup } from '../../utils/open-popup';
import { isInputMethodKey } from '../../utils/input-method';
import { toAriaPlacement } from '../../utils/placement';
import { useLaidOutDirection } from '../../utils/use-laid-out-direction';
import { useSteadyRef } from '../../utils/use-steady-ref';
import { tabbables } from '../../utils/focus';
import { richTooltipStyles, tooltipStyles } from './tooltip-styles';
import { TooltipPlacementContext, type TooltipPlacement } from './tooltip-placement';
import {
  DEFAULT_OFFSET,
  RichContext,
  TooltipContext,
  TooltipTrigger,
  keptOnHeldPress,
  useInTooltipTrigger,
  useResolvedDelays,
  useTooltipState,
  type RichContextValue,
  type TooltipContextValue,
  type TooltipTriggerProps,
} from './tooltip-trigger';
import { mergeDataTokens } from '../../utils/merge-data-tokens';
import type { RootDOMProps } from '../../utils/root-props';
import { useOpenSurface } from '../../utils/open-surface-store';
import { useNestedOverlayState } from '../../utils/overlay-nest';

export {
  TooltipPlacementContext,
  TooltipTrigger,
  useInTooltipTrigger,
  type TooltipPlacement,
  type TooltipTriggerProps,
};

/** A caret (8px) sits in the gap between the anchor and the tooltip. */
const offsetFor = (offset: number, caret: boolean) => offset + (caret ? 8 : 0);

/** Tooltips move off the screen edge in 8px steps (the spec), so keep 8px from it. */
const CONTAINER_PADDING = 8;

/**
 * React Aria resolves `start` / `end` from its locale, not the DOM; read the anchor's laid-out
 * direction and turn them into physical sides.
 */
function usePhysicalPlacement(
  placement: TooltipPlacement,
  triggerRef: RefObject<HTMLElement | null>,
): Placement {
  return toAriaPlacement(placement, useLaidOutDirection(triggerRef) === 'rtl');
}

/**
 * The side to reveal from: React Aria's resolved one, or until it has measured (its first
 * render reports none) the requested side, so the element is inserted with a placement and
 * its `@starting-style` clip applies.
 */
function revealSide(resolved: string | null | undefined, requested: Placement): string {
  return resolved ?? requested.split(' ')[0] ?? requested;
}

/** The caret points at the anchor from whichever side the tooltip ended up on. */
function caretStyle(placement: string, arrow: HTMLAttributes<HTMLElement>) {
  const side = placement.split(' ')[0];
  const rotation =
    { top: 0, bottom: 180, left: -90, right: 90 }[side as 'top' | 'bottom' | 'left' | 'right'] ?? 0;
  const style: CSSProperties = {
    ...arrow.style,
    position: 'absolute',
    rotate: `${rotation}deg`,
  };
  if (side === 'top') style.top = '100%';
  if (side === 'bottom') style.bottom = '100%';
  if (side === 'left') style.left = 'calc(100% - 4px)';
  if (side === 'right') style.right = 'calc(100% - 4px)';
  // Centre the 16px caret on the arrow position React Aria computed.
  if (side === 'top' || side === 'bottom') style.marginInlineStart = -8;
  else style.marginTop = -4;
  return style;
}

/* ------------------------------------------------------------------ Plain */

export interface TooltipClassNames {
  /** The visible surface: its colour, corners, padding and size. */
  panel?: string;
  /** The caret pointing at the anchor. */
  caret?: string;
}

/**
 * The outermost element's DOM attributes (`data-*`, `aria-*`, `title`, pointer events). A
 * `data-tokens` value joins the surface's token set instead, where the tokens resolve.
 */
type PopupDOMProps = RootDOMProps & {
  [data: `data-${string}`]: string | number | boolean | undefined;
};

export interface TooltipProps extends PopupDOMProps {
  /** The label: a few words, with no links or buttons (use a rich tooltip for those). */
  children: ReactNode;
  /** Draw a 16×8px caret pointing at the anchor. @default false */
  caret?: boolean;
  /**
   * Goes on the outermost element, which React Aria places against the anchor; the surface
   * inside keeps its size whatever layout class lands here. Style the surface with
   * `classNames.panel`.
   */
  className?: string;
  /** Inline styles for the outermost element; React Aria's position wins over them. */
  style?: CSSProperties;
  /** Ref to the outermost element. */
  ref?: Ref<HTMLDivElement>;
  /** Classes for each part, by slot. */
  classNames?: TooltipClassNames;
}

/** M3 plain tooltip: a short label in `inverse-surface`, inside a {@link TooltipTrigger}. */
export function Tooltip(props: TooltipProps) {
  const context = useContext(TooltipContext);
  if (!context) throw new Error('Tooltip must be rendered inside a TooltipTrigger');
  const { isPresent, isExiting, exitProps } = usePresence(context.state.isOpen);
  if (!isPresent) return null;
  return (
    <Overlay exiting={isExiting} topLayer>
      <TooltipPopup {...props} context={context} isExiting={isExiting} exitProps={exitProps} />
    </Overlay>
  );
}

function TooltipPopup({
  children,
  caret = false,
  className,
  style,
  ref,
  classNames,
  context,
  isExiting,
  exitProps,
  ...rest
}: TooltipProps & {
  context: TooltipContextValue;
  isExiting: boolean;
  exitProps: ReturnType<typeof usePresence>['exitProps'];
}) {
  const overlayRef = useObjectRef(ref);
  const { tooltipProps } = useTooltip(context.tooltipProps, context.state);
  const requested = usePhysicalPlacement(context.placement, context.triggerRef);
  const { overlayProps, arrowProps, placement } = useOverlayPosition({
    targetRef: context.triggerRef,
    overlayRef,
    placement: requested,
    offset: offsetFor(context.offset, caret),
    containerPadding: CONTAINER_PADDING,
    isOpen: true,
    // Without its own `onClose`, React Aria's close on scroll falls back to the close of
    // whatever overlay trigger last registered the same element, so a scroll while a menu
    // trigger's tooltip is shown or leaving closed the menu it had just opened.
    onClose: () => context.state.close(true),
  });
  const side = revealSide(placement, requested);
  const styles = tooltipStyles();
  const { 'data-tokens': appTokens, ...dom } = rest;
  return (
    <div
      {...mergeProps(dom, overlayProps)}
      style={{ ...style, ...overlayProps.style }}
      ref={overlayRef}
      // Only React Aria's insets apply (styles/utilities.css).
      data-overlay-placement=""
      className={styles.positioner({ class: className })}
    >
      <div
        {...mergeProps(tooltipProps, exitProps)}
        // The component tokens' hook (tooltip-tokens.ts).
        data-tokens={mergeDataTokens('md-comp-plain-tooltip', {
          'data-tokens': appTokens ?? (tooltipProps as { 'data-tokens'?: unknown })['data-tokens'],
        })}
        data-placement={side}
        data-exiting={isExiting || undefined}
        className={styles.panel({ class: classNames?.panel })}
      >
        {children}
        {caret && (
          <span
            aria-hidden="true"
            style={caretStyle(side, arrowProps)}
            className={styles.caret({ class: classNames?.caret })}
          />
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------- Rich */

export interface RichTooltipTriggerProps {
  /** The trigger (a library button), then a `<RichTooltip>`. */
  children: ReactNode;
  /**
   * A persistent rich tooltip opens when the trigger is pressed and stays, even after the
   * pointer leaves, until the trigger is pressed again, Escape, or a press anywhere outside it
   * (on another element or on empty space), or focus moving to another element. It's a
   * non-modal dialog: opening it leaves focus on the trigger, and it comes next in the Tab
   * order (trigger → its links and buttons → the rest of the page) without trapping focus.
   * A transient one (the spec's default) works like a plain tooltip: hover, focus
   * or a touch long press opens it, and it leaves 1.5s after the pointer or focus does.
   * @default false
   */
  persistent?: boolean;
  /** Bottom right of the anchor in left-to-right layouts (the spec). @default "bottom-start" */
  placement?: TooltipPlacement;
  /** Distance from the anchor in px. @default 4 */
  offset?: number;
  /**
   * Milliseconds of hover before a transient tooltip shows. Wins over a
   * {@link TooltipProvider}'s. Keyboard focus always shows it at once.
   * @default the nearest `TooltipProvider`'s, or 0
   */
  openDelay?: number;
  /** @deprecated Use `openDelay`, its name since 0.2.9; this one goes in a later minor release. */
  delay?: number;
  /**
   * Milliseconds before a transient tooltip hides after the pointer leaves. Wins over a
   * {@link TooltipProvider}'s. At least 100, whatever is set (0 is read as 100), so the pointer
   * can move onto the tooltip and keep it open (WCAG 1.4.13). Escape and focus leaving close
   * at once; a touch long press closes 1.5s after the finger lifts, whatever this says.
   * @default the nearest `TooltipProvider`'s, or 1500
   */
  closeDelay?: number;
  /**
   * The trigger opens nothing: a transient tooltip ignores hover, focus and long press, and a
   * persistent one's trigger works as a plain button, without `aria-expanded`. @default false
   */
  disabled?: boolean;
  /** Whether the tooltip is shown (controlled). */
  open?: boolean;
  /** Whether the tooltip starts shown when uncontrolled. @default false */
  defaultOpen?: boolean;
  /** Called when the tooltip shows or hides. */
  onOpenChange?: (open: boolean) => void;
}

/**
 * Shows a {@link RichTooltip} for its trigger. Transient by default (hover, keyboard focus or a
 * touch long press; it stays while hovered or focused within and leaves 1.5s later), or
 * `persistent`: opened by a press and kept until the trigger is pressed again, Escape, or a
 * press anywhere outside it. Focus stays on the trigger, and Tab moves on into the tooltip.
 * Use `persistent` when the tooltip holds actions keyboard users must reach.
 */
export function RichTooltipTrigger({ persistent = false, ...props }: RichTooltipTriggerProps) {
  return persistent ? <PersistentRichTrigger {...props} /> : <TransientRichTrigger {...props} />;
}

function PersistentRichTrigger({
  children,
  placement = 'bottom-start',
  offset = DEFAULT_OFFSET,
  disabled = false,
  open,
  defaultOpen,
  onOpenChange,
}: Omit<RichTooltipTriggerProps, 'persistent'>) {
  const state = useOverlayTriggerState({ isOpen: open, defaultOpen, onOpenChange });
  const triggerRef = useRef<HTMLElement>(null);
  const { triggerProps, overlayProps } = useOverlayTrigger({ type: 'dialog' }, state, triggerRef);
  const triggerValue = useTriggerProps({
    ...(disabled ? {} : (triggerProps as TriggerContextValue)),
    ref: triggerRef,
  });
  const [trigger, ...tooltip] = Children.toArray(children);
  return (
    <RichContext value={{ persistent: true, state, triggerRef, overlayProps, placement, offset }}>
      <TriggerContext value={triggerValue}>{trigger}</TriggerContext>
      {tooltip}
    </RichContext>
  );
}

function TransientRichTrigger({
  children,
  placement = 'bottom-start',
  offset = DEFAULT_OFFSET,
  openDelay,
  delay,
  closeDelay,
  disabled,
  open,
  defaultOpen,
  onOpenChange,
}: Omit<RichTooltipTriggerProps, 'persistent'>) {
  const options = {
    ...useResolvedDelays(openDelay, delay, closeDelay),
    isDisabled: disabled,
    isOpen: open,
    defaultOpen,
    onOpenChange,
  };
  const [state, longPressProps] = useTooltipState(options);
  const triggerRef = useRef<HTMLElement>(null);
  const { triggerProps, tooltipProps } = useTooltipTrigger(options, state, triggerRef);
  const triggerValue = useTriggerProps({
    ...(mergeProps(keptOnHeldPress(triggerProps), longPressProps) as TriggerContextValue),
    ref: triggerRef,
  });
  const [trigger, ...tooltip] = Children.toArray(children);
  return (
    <RichContext value={{ persistent: false, state, triggerRef, tooltipProps, placement, offset }}>
      <TriggerContext value={triggerValue}>{trigger}</TriggerContext>
      {tooltip}
    </RichContext>
  );
}

export interface RichTooltipClassNames {
  /** The visible surface: its colour, corners, padding, size and shadow. */
  panel?: string;
  /** The subhead. */
  title?: string;
  /** The supporting text. */
  text?: string;
  /** The row holding the action(s). */
  actions?: string;
  /** The caret pointing at the anchor. */
  caret?: string;
}

export interface RichTooltipProps extends Omit<PopupDOMProps, 'title'> {
  /** Supporting text. */
  children: ReactNode;
  /** Subhead; it also names a persistent tooltip. */
  title?: ReactNode;
  /** Action(s), usually a text `Button`. */
  action?: ReactNode;
  /** Name of a persistent tooltip when there is no `title`. */
  'aria-label'?: string;
  /** Draw a 16×8px caret pointing at the anchor. @default false */
  caret?: boolean;
  /**
   * Goes on the outermost element, which React Aria places against the anchor; the surface
   * inside keeps its size whatever layout class lands here. Style the surface with
   * `classNames.panel`.
   */
  className?: string;
  /** Inline styles for the outermost element; React Aria's position wins over them. */
  style?: CSSProperties;
  /** Ref to the outermost element. */
  ref?: Ref<HTMLDivElement>;
  /** Classes for each part, by slot. */
  classNames?: RichTooltipClassNames;
}

/**
 * M3 rich tooltip: a subhead, supporting text and an optional action on
 * `surface-container`, inside a {@link RichTooltipTrigger}. A transient one is a
 * `role="tooltip"` describing its trigger; a persistent one is a non-modal popover dialog.
 *
 * @example
 * <RichTooltipTrigger>
 *   <Button variant="text">What's this?</Button>
 *   <RichTooltip title="Grouped tabs">Tabs with the same site stay together.</RichTooltip>
 * </RichTooltipTrigger>
 */
export function RichTooltip(props: RichTooltipProps) {
  const context = useContext(RichContext);
  if (!context) throw new Error('RichTooltip must be rendered inside a RichTooltipTrigger');
  const { isPresent, isExiting, exitProps } = usePresence(context.state.isOpen);
  if (!isPresent) return null;
  const shared = { isExiting, exitProps };
  return (
    // A persistent one handles its own Tab order and focus return (`useTabOrderAfterTrigger`):
    // the overlay's restoring focus scope would send Shift+Tab from its first control to
    // whatever precedes the trigger.
    <Overlay exiting={isExiting} topLayer disableFocusManagement={context.persistent}>
      {context.persistent ? (
        <PersistentRichPopup {...props} {...shared} context={context} />
      ) : (
        <TransientRichPopup {...props} {...shared} context={context} />
      )}
    </Overlay>
  );
}

type PopupProps<Context> = RichTooltipProps & {
  context: Context;
  isExiting: boolean;
  exitProps: ReturnType<typeof usePresence>['exitProps'];
};

function PersistentRichPopup({
  context,
  isExiting,
  exitProps,
  ...props
}: PopupProps<Extract<RichContextValue, { persistent: true }>>) {
  const attachRef = useObjectRef(props.ref);
  // What's below runs as the tooltip opens, not again whenever the app passes another ref.
  const popoverRef = useSteadyRef(attachRef);
  const titleId = useId();
  const requested = usePhysicalPlacement(context.placement, context.triggerRef);
  const { state, triggerRef } = context;
  // The trigger toggles it itself: focus or a press moving to it isn't "outside".
  const isOutside = (element: Element | null) => !triggerRef.current?.contains(element);
  const { popoverProps, arrowProps, placement } = usePopover(
    {
      triggerRef,
      popoverRef,
      placement: requested,
      offset: offsetFor(context.offset, props.caret ?? false),
      containerPadding: CONTAINER_PADDING,
      isNonModal: true,
      // Escape inside is handled below, and elsewhere in `useTabOrderAfterTrigger`.
      isKeyboardDismissDisabled: true,
      shouldCloseOnInteractOutside: isOutside,
    },
    useNestedOverlayState(state),
  );
  useOpenSurface('popup', popoverRef);
  // "They only disappear once a person interacts with another UI element": a press anywhere
  // else closes it, which a non-modal popover doesn't do on its own.
  useInteractOutside({
    ref: popoverRef,
    isDisabled: isExiting,
    onInteractOutside: (event) => {
      if (isOutside(event.target as Element | null)) state.close();
    },
  });
  useTabOrderAfterTrigger(popoverRef, triggerRef, state, isExiting);
  // Escape inside is the focused control's first (a field clears its text, a list closes), and
  // closes the tooltip, not the dialog around its trigger, when nothing took it.
  const closeOnEscape = (event: ReactKeyboardEvent<HTMLElement>) => {
    const target = event.target as Element;
    if (event.key !== 'Escape' || event.defaultPrevented || isInputMethodKey(event)) return;
    // React hands it the keys of an overlay opened from inside it too.
    if (!event.currentTarget.contains(target) || hasOpenPopup(target)) return;
    event.preventDefault();
    event.stopPropagation();
    state.close();
    triggerRef.current?.focus();
  };
  // A non-modal dialog (no `aria-modal`), named by its subhead. Not React Aria's `useDialog`,
  // which moves focus into it: focus stays on the trigger. `tabIndex={-1}` (not in the Tab
  // order) lets a press on its text take focus, so Escape still closes it then.
  const dialogProps = {
    role: 'dialog',
    tabIndex: -1,
    ...(props.title != null
      ? { 'aria-labelledby': titleId }
      : { 'aria-label': props['aria-label'] }),
  };
  return (
    <RichBody
      {...props}
      popupRef={attachRef}
      titleId={titleId}
      positionProps={{ ...popoverProps, onKeyDown: closeOnEscape }}
      domProps={mergeProps(dialogProps, context.overlayProps, exitProps)}
      placement={revealSide(placement, requested)}
      arrowProps={arrowProps}
      isExiting={isExiting}
    />
  );
}

/**
 * The overlay the trigger sits in, when it's modal: Tab goes round its controls, not on to the
 * page. Modal is told by the rest of the document holding nothing Tab reaches, since React Aria
 * turns it off (`inert`, or `aria-hidden` where that isn't supported); what floats above every
 * layer (this tooltip, a snackbar) stays on and doesn't count.
 */
function modalAround(trigger: HTMLElement): HTMLElement | null {
  const overlay = trigger.closest<HTMLElement>('[data-overlay-scope]');
  if (!overlay) return null;
  const outside = tabbables(
    document.body,
    (el) =>
      overlay.contains(el) ||
      el.closest('[data-react-aria-top-layer], [aria-hidden="true"]') !== null,
  );
  return outside.length === 0 ? overlay : null;
}

/**
 * Puts a persistent rich tooltip next in the Tab order after its trigger, though it's
 * portalled to the end of the document (the spec: focus goes parent element → link → button,
 * and people "move linearly through the rest of the page"). Tab from the trigger enters it,
 * Tab from its last control goes on to whatever follows the trigger (in a modal dialog or sheet,
 * round to its first control), and Shift+Tab reverses both. Escape on the trigger closes it, and
 * inside it too when the focused control has no use for the key (`PersistentRichPopup`). Focus leaving the trigger for anything but the
 * tooltip closes it too: left open, it was the overlay on top, and Escape closed neither it nor
 * the dialog it was in (2026-12-26). Escape elsewhere in that dialog closes it first.
 */
function useTabOrderAfterTrigger(
  popoverRef: RefObject<HTMLElement | null>,
  triggerRef: RefObject<HTMLElement | null>,
  state: OverlayTriggerState,
  isExiting: boolean,
) {
  useEffect(() => {
    if (isExiting) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const popover = popoverRef.current;
      const trigger = triggerRef.current;
      if (event.defaultPrevented || !popover || !trigger) return;
      const active = document.activeElement;
      const onTrigger = active === trigger;
      if (event.key === 'Escape') {
        if (isInputMethodKey({ nativeEvent: event })) return;
        // Inside, the control hears it first (`PersistentRichPopup`). Elsewhere in the dialog it
        // can close a popup of the control.
        const theirs =
          !active ||
          popover.contains(active) ||
          !trigger.closest('[data-overlay-scope]')?.contains(active) ||
          hasOpenPopup(active);
        if (!onTrigger && theirs) return;
        // Before any enclosing overlay (a dialog) sees it: the tooltip is on top.
        event.preventDefault();
        event.stopPropagation();
        state.close();
        return;
      }
      if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return;
      const inside = tabbables(popover);
      if (inside.length === 0) return;
      // The first tabbable after the trigger in the page, leaving the tooltip out. In a modal
      // overlay it's looked for there, going round: to the trigger itself when it's alone.
      const following = () => {
        const modal = modalAround(trigger);
        const others = tabbables(
          modal ?? document.body,
          (el) => popover.contains(el) || trigger.contains(el),
        );
        const after = others.find(
          (el) => trigger.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING,
        );
        return after ?? (modal ? (others[0] ?? trigger) : undefined);
      };
      let target: HTMLElement | undefined;
      if (!event.shiftKey) {
        if (onTrigger) target = inside[0];
        else if (active === inside.at(-1)) target = following();
      } else if (active === inside[0]) target = trigger;
      else if (active instanceof HTMLElement && active === following()) target = inside.at(-1);
      if (!target) return;
      event.preventDefault();
      // A dialog's focus scope hears Tab after this and would move focus once more.
      event.stopPropagation();
      const leaves = !event.shiftKey && !onTrigger && target !== trigger;
      target.focus();
      // As on a page, where React Aria closes it as focus leaves; not inside another focus scope.
      if (leaves) state.close();
    };
    // Nowhere (`null`) is another window, or a control that went: it stays.
    const onFocusOut = (event: globalThis.FocusEvent) => {
      const trigger = triggerRef.current;
      const to = event.relatedTarget;
      if (!(to instanceof Node) || !trigger?.contains(event.target as Node)) return;
      if (!trigger.contains(to) && !popoverRef.current?.contains(to)) state.close();
    };
    // Capture: before the trigger's and the popover's own key handling.
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, [popoverRef, triggerRef, state, isExiting]);
}

function TransientRichPopup({
  context,
  isExiting,
  exitProps,
  ...props
}: PopupProps<Extract<RichContextValue, { persistent: false }>>) {
  const overlayRef = useObjectRef(props.ref);
  const titleId = useId();
  const { state } = context;
  const { tooltipProps } = useTooltip(context.tooltipProps, state);
  const requested = usePhysicalPlacement(context.placement, context.triggerRef);
  const { overlayProps, arrowProps, placement } = useOverlayPosition({
    targetRef: context.triggerRef,
    overlayRef,
    placement: requested,
    offset: offsetFor(context.offset, props.caret ?? false),
    containerPadding: CONTAINER_PADDING,
    isOpen: true,
    // Its own close on scroll, never a menu's sharing the trigger (see `TooltipPopup`).
    onClose: () => state.close(true),
  });
  // It may hold an action: stay open while focus is inside, and leave after focus does.
  const focusProps = {
    onFocus: () => state.open(true),
    onBlur: (event: FocusEvent<HTMLElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) state.close();
    },
  };
  return (
    <RichBody
      {...props}
      popupRef={overlayRef}
      titleId={titleId}
      positionProps={overlayProps}
      domProps={mergeProps(tooltipProps, focusProps, exitProps)}
      placement={revealSide(placement, requested)}
      arrowProps={arrowProps}
      isExiting={isExiting}
    />
  );
}

function RichBody({
  children,
  title,
  action,
  caret = false,
  className,
  style,
  classNames,
  popupRef,
  titleId,
  positionProps,
  domProps,
  placement,
  arrowProps,
  isExiting,
  ...rest
}: RichTooltipProps & {
  popupRef: RefObject<HTMLDivElement | null>;
  titleId: string;
  /** React Aria's placement, for the outermost element. */
  positionProps: HTMLAttributes<HTMLElement>;
  /** The surface's role, naming, focus and exit props. */
  domProps: HTMLAttributes<HTMLElement>;
  placement: string;
  arrowProps: HTMLAttributes<HTMLElement>;
  isExiting: boolean;
}) {
  const styles = richTooltipStyles({ subhead: title != null, action: action != null });
  // The ref already reached `popupRef`, and `aria-label` names the dialog through `domProps`.
  const { 'data-tokens': appTokens, 'aria-label': _label, ref: _ref, ...dom } = rest;
  return (
    <div
      {...mergeProps(dom, positionProps)}
      style={{ ...style, ...positionProps.style }}
      ref={popupRef}
      data-overlay-placement=""
      className={styles.positioner({ class: className })}
    >
      <div
        {...domProps}
        // The component tokens' hook (tooltip-tokens.ts).
        data-tokens={mergeDataTokens('md-comp-rich-tooltip', {
          'data-tokens': appTokens ?? (domProps as { 'data-tokens'?: unknown })['data-tokens'],
        })}
        data-placement={placement}
        data-exiting={isExiting || undefined}
        className={styles.panel({ class: classNames?.panel })}
      >
        {title != null && (
          <div
            id={titleId}
            data-slot="subhead"
            className={styles.title({ class: classNames?.title })}
          >
            {title}
          </div>
        )}
        <div data-slot="text" className={styles.text({ class: classNames?.text })}>
          {children}
        </div>
        {action != null && (
          <div className={styles.actions({ class: classNames?.actions })}>{action}</div>
        )}
        {caret && (
          <span
            aria-hidden="true"
            style={caretStyle(placement, arrowProps)}
            className={styles.caret({ class: classNames?.caret })}
          />
        )}
      </div>
    </div>
  );
}
