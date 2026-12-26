'use client';

import {
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type TransitionEvent,
} from 'react';
import {
  mergeProps,
  useDialog,
  useFocusRing,
  useModalOverlay,
  useObjectRef,
  type AriaDialogProps,
} from 'react-aria';
import { useOverlayTriggerState, type OverlayTriggerState } from 'react-stately';
import { useLabels } from '../labels/use-labels';
import { Overlay } from '../../primitives/Overlay';
import { TriggerContext } from '../../primitives/TriggerContext';
import { usePresence } from '../../primitives/use-presence';
import { isInputMethodKey } from '../../utils/input-method';
import { useCloseOnBack } from '../../utils/close-on-back';
import { useTriggerOpenChange } from '../../utils/use-trigger-open-change';
import { closedByOverlayOptions, type ClosedBy } from '../../utils/closed-by';
import { cn } from '../../utils/cn';
import { isReleased } from '../../utils/is-released';
import { useFirstFocus } from '../../utils/use-first-focus';
import { useFocusAfterRemoval } from '../../utils/use-focus-after-removal';
import { useSteadyRef } from '../../utils/use-steady-ref';
import { mergeDataTokens } from '../../utils/merge-data-tokens';
import { useThemeScope } from '../../theme/context';
import { IconButton } from '../icon-button/IconButton';
import { CloseIcon, CollapseIcon } from './sheet-icons';
import { contentGesture, scrolledAbove, type ContentGesture } from './bottom-sheet-gesture';
import { DRAG_SLOP, ownsGesture } from './sheet-gesture';
import {
  EXIT_DISTANCE,
  releaseMotion,
  releaseVelocity,
  settleTarget,
  type DragSample,
  type ReleaseMotion,
} from './sheet-settle';
import { usePeekInert } from './use-peek-inert';
import { SHEET_EXIT_PROPERTIES, bottomSheetStyles } from './sheet-styles';
import { useKeyboardInset } from './use-keyboard-inset';
import { SheetTriggerContext } from './SheetTrigger';

export interface BottomSheetClassNames {
  /**
   * The outermost element, which places the sheet (where `className` and `style` go too):
   * `fixed` to the window's bottom by default, or, for example, `absolute` to a region.
   */
  container?: string;
  /** The dimmed layer behind a modal sheet. */
  scrim?: string;
  /** The sheet's surface: its colour, corners and shadow. */
  panel?: string;
  /** The drag handle's 48px pressable area. */
  handle?: string;
  /** The drag handle's visible bar, inside `handle`. */
  handleBar?: string;
  /** The row holding the close (modal) or collapse (standard) button. */
  closeRow?: string;
  /** The close or collapse icon button. */
  close?: string;
  /** The scrollable content area. */
  content?: string;
}

/** Words the bottom sheet announces. */
export interface BottomSheetLabels {
  /**
   * The drag handle while the sheet is half open or collapsed (it expands the sheet).
   * @default "Expand sheet"
   */
  expand: string;
  /** The drag handle and collapse button of a fully open standard sheet. @default "Collapse sheet" */
  collapse: string;
  /** The drag handle of a fully open modal sheet (it closes the sheet). @default "Close sheet" */
  dismiss: string;
  /** The close button of a modal sheet that fills the window height. @default "Close" */
  close: string;
}

const DEFAULT_LABELS: BottomSheetLabels = {
  expand: 'Expand sheet',
  collapse: 'Collapse sheet',
  dismiss: 'Close sheet',
  close: 'Close',
};

/**
 * Where a standard bottom sheet rests: `collapsed` to its `peekHeight`, or `expanded` to its
 * full height (Compose `SheetValue.PartiallyExpanded` and `SheetValue.Expanded`). A sheet whose
 * content is no taller than the peek height is always expanded.
 */
export type BottomSheetDetent = 'collapsed' | 'expanded';

/** The interactive strip at the top of a sheet without a drag handle (m3.material.io). */
const DRAG_ZONE = 48;

/**
 * Whether the element is a control whose popup is open (WAI-ARIA: an expanded combobox, or a
 * button with `aria-haspopup`), as it reads while its own key handler is closing the popup:
 * React commits the change after the event. A disclosure (`aria-expanded` alone) has none.
 */
function hasOpenPopup(element: Element) {
  if (element.getAttribute('aria-expanded') !== 'true') return false;
  const popup = element.getAttribute('aria-haspopup');
  return element.getAttribute('role') === 'combobox' || (popup !== null && popup !== 'false');
}

type Naming =
  | {
      /** Accessible name when there's no visible title. Required without `aria-labelledby`. */
      'aria-label': string;
    }
  | {
      /** Id of the visible title that names the sheet. Required without `aria-label`. */
      'aria-labelledby': string;
    };

interface BottomSheetOwnProps {
  /**
   * `modal` opens over a scrim as a dialog that blocks the page; `standard` sits over the
   * page without a scrim, so both can be used at once, and rests collapsed at `peekHeight`
   * or expanded (`detent`). @default "modal"
   */
  variant?: 'modal' | 'standard';
  /** Whether the sheet is open (controlled). */
  open?: boolean;
  /** Whether the sheet starts open when uncontrolled. @default false, or true when standard */
  defaultOpen?: boolean;
  /**
   * Called when the sheet opens or closes, inside a `SheetTrigger` too (beside the trigger's
   * own), so a component built on the sheet hears every way it closes.
   */
  onOpenChange?: (open: boolean) => void;
  /** Show the drag handle. Without it, the top 48px of the sheet still drags. @default true */
  dragHandle?: boolean;
  /**
   * Whether dragging the handle, the top of the sheet or (touch and pen) its content moves
   * the sheet. Without it the handle stays a button (a press, Enter or Space), and Escape,
   * the scrim and the close button work as before.
   * @default true
   */
  swipeable?: boolean;
  /**
   * Open fully instead of to half the window when the content is taller than half the
   * window (modal). @default false
   */
  skipPartiallyExpanded?: boolean;
  /**
   * Height of a collapsed standard sheet, px. While collapsed, the content's top-level parts
   * that don't fit entirely in it are `inert`. @default 56
   */
  peekHeight?: number;
  /**
   * Where a standard sheet rests (controlled): `collapsed` at `peekHeight` or `expanded` to
   * its full height, so the app can raise or lower it ("can be set by the system or toggled
   * by the user", m3.material.io). Its handle, a drag, Escape and its collapse button then
   * only call `onDetentChange`. A modal sheet ignores it.
   */
  detent?: BottomSheetDetent;
  /**
   * Where a standard sheet first rests when uncontrolled; `expanded` opens it fully raised
   * (Compose `rememberStandardBottomSheetState(initialValue = SheetValue.Expanded)`). It
   * applies each time the sheet opens. A modal sheet ignores it.
   * @default "collapsed"
   */
  defaultDetent?: BottomSheetDetent;
  /**
   * Called when a standard sheet moves to another detent: by its handle (a press, Enter or
   * Space, or a drag), Escape or its collapse button. Not called for a modal sheet.
   */
  onDetentChange?: (detent: BottomSheetDetent) => void;
  /**
   * How the user can close a modal sheet, as HTML's `<dialog closedby>`: `any` (Escape, a
   * press on the scrim or a drag down), `closerequest` (Escape or a drag down) or `none`
   * (only its buttons or the app). @default "any"
   */
  closedBy?: ClosedBy;
  /**
   * Back closes a modal sheet (the browser's Back button, Android's back gesture, the iPhone's edge
   * swipe), through the same path as Escape; `false` leaves Back to the page. Off when `closedBy`
   * is `"none"` unless set: with `closedBy="none"`, `closeOnBack` keeps Back on the page, the sheet
   * stays open and `onOpenChange` isn't called. A sheet still open after a Back (it asked first, or
   * `closedBy="none"`) takes the next Back once its history entry comes back, at the next press, or
   * key other than Escape; a Back before that leaves the page.
   * @default true, or false when closedBy is "none"
   */
  closeOnBack?: boolean;
  /**
   * While the sheet fills the window height, show a close button (modal) or a collapse
   * button (standard) at its top end. @default true
   */
  closeButton?: boolean;
  /** Replaces the close button's icon. */
  closeIcon?: ReactElement;
  /** Replaces the collapse button's icon. */
  collapseIcon?: ReactElement;
  /**
   * Words the sheet announces, with English defaults. A {@link LabelsProvider} sets them for the
   * whole app.
   */
  labels?: Partial<BottomSheetLabels>;
  children?: ReactNode | ((props: { close: () => void }) => ReactNode);
  /** Classes for each part, by slot. */
  classNames?: BottomSheetClassNames;
  /**
   * Goes with `style` on the outermost element, the container that places the sheet, so a
   * layout class (`absolute`, `fixed`, a transform) moves the whole sheet and never clips or
   * stretches its surface. Style the surface with `classNames.panel`; `ref`, `data-*` and
   * other attributes go on the panel.
   */
  className?: string;
  /** Goes on the outermost element, with `className`. */
  style?: CSSProperties;
  /** Ref to the panel, the sheet's surface (`role="dialog"`). */
  ref?: Ref<HTMLDivElement>;
}

export type BottomSheetProps = BottomSheetOwnProps &
  Naming &
  Omit<ComponentPropsWithRef<'div'>, keyof BottomSheetOwnProps | 'aria-label' | 'aria-labelledby'>;

/**
 * M3 bottom sheet. A `modal` sheet slides up over a scrim, opening to half the window when
 * its content is taller (drag the handle up, or press it, to expand), and closes on a drag
 * down, a press on the scrim or Escape, in one press from any height. A
 * `standard` sheet sits over the page without a scrim, collapsed to `peekHeight` until it
 * is expanded, or opening expanded with `defaultDetent="expanded"`; `detent` and
 * `onDetentChange` control it.
 *
 * @example
 * <SheetTrigger>
 *   <Button>Share</Button>
 *   <BottomSheet aria-label="Share">{({ close }) => <ShareOptions onPick={close} />}</BottomSheet>
 * </SheetTrigger>
 */
export function BottomSheet({
  variant = 'modal',
  open,
  defaultOpen,
  onOpenChange,
  closeOnBack,
  ...props
}: BottomSheetProps) {
  const trigger = useContext(SheetTriggerContext);
  const ownState = useOverlayTriggerState({
    isOpen: open,
    defaultOpen: defaultOpen ?? (variant === 'standard' ? true : undefined),
    onOpenChange,
  });
  const triggerState = variant === 'modal' ? trigger?.state : undefined;
  const state = triggerState ?? ownState;
  useTriggerOpenChange(triggerState?.isOpen, onOpenChange);
  const { isPresent, isExiting, exitProps } = usePresence(state.isOpen, SHEET_EXIT_PROPERTIES);
  useCloseOnBack({
    open: variant === 'modal' && state.isOpen && !isExiting,
    onClose: state.close,
    enabled: closeOnBack,
    closedBy: props.closedBy,
  });
  if (!isPresent) return null;
  if (variant === 'standard')
    return (
      <BottomSheetPanel
        {...props}
        variant="standard"
        state={state}
        isExiting={isExiting}
        exitProps={exitProps}
      />
    );
  return (
    <Overlay exiting={isExiting}>
      <ModalBottomSheet
        {...props}
        state={state}
        isExiting={isExiting}
        exitProps={exitProps}
        triggerOverlayProps={trigger?.overlayProps}
      />
    </Overlay>
  );
}

function ModalBottomSheet({
  state,
  isExiting,
  triggerOverlayProps,
  closedBy = 'any',
  classNames,
  ref,
  ...props
}: Omit<PanelProps, 'variant' | 'panelProps'> & { triggerOverlayProps?: { id?: string } }) {
  const attachRef = useObjectRef(ref as Ref<HTMLDivElement>);
  // What's below runs as the sheet opens, not again whenever the app passes another ref.
  const panelRef = useSteadyRef(attachRef);
  // Escape closes it through React Aria's overlay, in one press from any detent (WAI-ARIA APG
  // modal dialog; HTML's close request), as `Dialog` and `SideSheet`: only the topmost overlay
  // closes, so Escape in an overlay opened from inside the sheet (an autocomplete's list, a
  // dialog while it saves) is that overlay's own, whether or not it closes on it.
  const { modalProps, underlayProps } = useModalOverlay(
    closedByOverlayOptions(closedBy, isExiting),
    state,
    panelRef,
  );
  const { dialogProps } = useDialog(props as AriaDialogProps, panelRef);
  // Initial focus goes to the first interactive element (the drag handle, when there is one;
  // M3), as in a Dialog, not to the panel.
  useFirstFocus(panelRef);
  const styles = bottomSheetStyles();
  return (
    <>
      <div
        aria-hidden="true"
        data-exiting={isExiting || undefined}
        className={styles.scrim({ class: classNames?.scrim })}
      />
      <div {...underlayProps} className="fixed inset-0 z-(--md-sys-z-sheet)">
        <BottomSheetPanel
          {...props}
          variant="modal"
          closedBy={closedBy}
          state={state}
          isExiting={isExiting}
          classNames={classNames}
          ref={attachRef}
          panelProps={mergeProps(triggerOverlayProps ?? {}, modalProps, dialogProps)}
        />
      </div>
    </>
  );
}

type PanelProps = Omit<BottomSheetProps, 'open' | 'defaultOpen' | 'onOpenChange' | 'variant'> & {
  variant: 'modal' | 'standard';
  state: OverlayTriggerState;
  isExiting: boolean;
  exitProps: ReturnType<typeof usePresence>['exitProps'];
  /** Props from the modal overlay and dialog hooks. */
  panelProps?: HTMLAttributes<HTMLElement>;
};

/** The sheet itself: the moving wrapper, the panel, its handle and its detents. */
function BottomSheetPanel({
  variant,
  state,
  isExiting,
  exitProps,
  panelProps: overlayPanelProps,
  dragHandle = true,
  swipeable = true,
  skipPartiallyExpanded = false,
  peekHeight = 56,
  detent: detentProp,
  defaultDetent = 'collapsed',
  onDetentChange,
  closedBy = 'any',
  closeButton = true,
  closeIcon,
  collapseIcon,
  labels: labelsProp,
  children,
  className,
  classNames,
  style,
  ref,
  ...rest
}: PanelProps) {
  const labels = useLabels('BottomSheet', DEFAULT_LABELS, labelsProp);
  const standard = variant === 'standard';
  const attachRef = useObjectRef(ref as Ref<HTMLDivElement>);
  // One ref for the sheet's life: the render that takes a focused control away can bring another.
  const panelRef = useSteadyRef(attachRef);
  const motionRef = useRef<HTMLDivElement>(null);
  const styles = bottomSheetStyles({ variant, swipeable });
  const [height, setHeight] = useState(0);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  // The lower detent is half the window (modal) or the peek height (standard); `null` rests
  // on the lower detent when there is one.
  const [ownDetent, setOwnDetent] = useState<'expanded' | 'lower' | null>(
    standard && defaultDetent === 'expanded' ? 'expanded' : null,
  );
  const controlledDetent =
    standard && detentProp !== undefined
      ? detentProp === 'expanded'
        ? 'expanded'
        : 'lower'
      : undefined;
  const detent = controlledDetent ?? ownDetent;
  const [drag, setDrag] = useState<number | null>(null);
  // A drag's settle continues at the speed the pointer let go with, as Compose's
  // `animateTo(target, velocity)` does: the spring starts with that velocity, as a `linear()`
  // easing and duration set on the moving layer until its move ends (2026-10-17; it started
  // from rest). Under reduced motion settling stays instant.
  const { motion: motionScheme } = useThemeScope();
  const [settleMotion, setSettleMotion] = useState<ReleaseMotion | null>(null);
  // A drag let go to close: the offset stays where the pointer left it, so the exit leaves
  // from there (and, under reduced motion, fades there, as the side sheet does). If the
  // sheet is still open after that render, the app refused and the sheet springs back.
  const [dragClosing, setDragClosing] = useState(false);
  if (dragClosing && state.isOpen) {
    setDragClosing(false);
    setDrag(null);
    setSettleMotion(null);
  }
  const contentRef = useRef<HTMLDivElement>(null);
  const pointer = useRef({
    pending: false,
    fromHandle: false,
    /** Started on the content, where a drag only moves the sheet once it picks `drag`. */
    fromContent: false,
    gesture: 'undecided' as ContentGesture,
    x: 0,
    y: 0,
    offset: 0,
    id: 0,
    samples: [] as DragSample[],
  });

  // The lower detent: a modal sheet taller than half the window opens to half (Compose's
  // PartiallyExpanded); a standard sheet collapses to its peek height (BottomSheetScaffold).
  const lowerOffset = standard ? height - peekHeight : height - viewport.height / 2;
  const hasLower = standard ? height > peekHeight : !skipPartiallyExpanded && lowerOffset > 0;
  // Where the sheet rests: the lower detent only when it has one.
  const current = detent === 'expanded' || !hasLower ? 'expanded' : 'lower';
  const restingOffset = current === 'lower' ? lowerOffset : 0;
  const offset = drag ?? restingOffset;
  const maxOffset = standard ? Math.max(0, lowerOffset) : height;
  const detentName = current === 'expanded' ? 'expanded' : standard ? 'collapsed' : 'partial';

  // Moving down to a lower detent while staying open (Escape, the handle or the collapse
  // button on a full sheet, or the app lowering it) runs on the fast effects spring, which
  // doesn't overshoot, as Compose's `partialExpand()` (`hideMotionSpec`); on the spatial
  // spring the sheet dropped a few pixels below the detent. A drag's settle keeps the
  // spatial spring (Compose's `anchoredDraggableMotion`), and so do the entry and every
  // move up. It's state, rendered with the move, so the transition starts with it.
  const [lowering, setLowering] = useState(false);
  const [previousControlled, setPreviousControlled] = useState(controlledDetent);
  if (controlledDetent !== previousControlled) {
    setPreviousControlled(controlledDetent);
    setLowering(controlledDetent === 'lower');
    setSettleMotion(null);
  }

  /** Moves to `next`, telling `onDetentChange` when a standard sheet's detent changes. */
  const setDetent = (next: 'expanded' | 'lower', fromDrag = false) => {
    setLowering(next === 'lower' && !fromDrag);
    if (!fromDrag) setSettleMotion(null);
    if (controlledDetent === undefined) setOwnDetent(next);
    const resting = next === 'lower' && hasLower ? 'lower' : 'expanded';
    if (standard && resting !== current)
      onDetentChange?.(resting === 'expanded' ? 'expanded' : 'collapsed');
  };

  useLayoutEffect(() => {
    const element = motionRef.current;
    if (!element) return;
    const measure = () => {
      setHeight(element.offsetHeight);
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(element);
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const close = state.close;

  // A modal sheet's last anchor is closed, unless the user may not close it (`closedBy="none"`).
  const closable = !standard && closedBy !== 'none';
  const anchors = [0, ...(hasLower ? [lowerOffset] : []), ...(closable ? [height] : [])];

  const settle = (target: number, velocity: number) => {
    const closing = !standard && target >= height - 0.5;
    // A closing sheet leaves to 112% of its height on the fast spatial spring (its exit).
    const end = closing ? height * EXIT_DISTANCE : target;
    setSettleMotion(releaseMotion(motionScheme, closing, velocity, end - (drag ?? restingOffset)));
    if (closing) {
      setDragClosing(true);
      close();
    } else {
      setDrag(null);
      setDetent(target === 0 ? 'expanded' : 'lower', true);
    }
  };

  /** The handle's action: expand a lower sheet, collapse a standard one, close a modal one. */
  const cycle = () => {
    if (current === 'lower') setDetent('expanded');
    else if (standard) setDetent('lower');
    else close();
  };

  const startPointer = (
    event: PointerEvent<HTMLElement>,
    fromHandle: boolean,
    fromContent = false,
  ) => {
    // A leaving sheet takes no new drag.
    if (event.button !== 0 || isExiting) return;
    setSettleMotion(null);
    pointer.current = {
      pending: true,
      fromHandle,
      fromContent,
      gesture: 'undecided',
      x: event.clientX,
      y: event.clientY,
      offset: restingOffset,
      id: event.pointerId,
      samples: [{ position: event.clientY, time: event.timeStamp }],
    };
  };
  const movePointer = (event: PointerEvent<HTMLElement>) => {
    const start = pointer.current;
    if (!start.pending) return;
    if (isReleased(event)) return cancelPointer();
    if (start.fromContent && start.gesture !== 'drag') {
      // Once a touch on the content picks scrolling or dragging, it keeps that choice.
      start.gesture = contentGesture(
        event.clientX - start.x,
        event.clientY - start.y,
        scrolledAbove(event.target as Element, contentRef.current!),
        current === 'lower',
      );
      if (start.gesture === 'undecided') return;
      if (start.gesture === 'scroll') {
        start.pending = false;
        return;
      }
    }
    // Without `swipeable` the handle is only a button: a move never drags it.
    if (!swipeable) return;
    start.samples = [...start.samples, { position: event.clientY, time: event.timeStamp }];
    if (drag === null && Math.abs(event.clientY - start.y) <= DRAG_SLOP) return;
    if (drag === null) event.currentTarget.setPointerCapture?.(start.id);
    const raw = start.offset + event.clientY - start.y;
    setDrag(Math.min(maxOffset, Math.max(0, raw)));
    // A drag up from the content that has raised the sheet fully scrolls the content with the
    // rest of the move, as Compose's nested scroll hands it over.
    if (start.fromContent && contentRef.current) contentRef.current.scrollTop = Math.max(0, -raw);
  };
  const endPointer = (event: PointerEvent<HTMLElement>) => {
    const start = pointer.current;
    if (!start.pending) return;
    start.pending = false;
    if (drag === null) {
      // A press on the handle cycles the sheet (Compose's handle click).
      if (start.fromHandle) cycle();
      return;
    }
    // From the last 100ms of moves, so a slow drag ending in a flick reads as a fling.
    const velocity = releaseVelocity([
      ...start.samples,
      { position: event.clientY, time: event.timeStamp },
    ]);
    settle(settleTarget(anchors, start.offset, drag, velocity), velocity);
  };
  const cancelPointer = () => {
    pointer.current.pending = false;
    setSettleMotion(null);
    setDrag(null);
  };

  // Without a handle the top 48px of the sheet still drags it (m3.material.io).
  const onZonePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    // React hands the sheet the presses in what is opened from it too, such as a dialog.
    if (!swipeable || !event.currentTarget.contains(event.target as Node)) return;
    const top = event.currentTarget.getBoundingClientRect().top;
    if (event.clientY - top <= DRAG_ZONE) startPointer(event, false);
  };

  // A touch (or pen) drag down on content scrolled to its top moves the sheet, as the
  // handle does. Mouse drags select text instead, as they always have on the web.
  const onContentPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const content = contentRef.current;
    const target = event.target as Element;
    pointer.current.fromContent = false;
    if (!swipeable || event.pointerType === 'mouse' || !content?.contains(target)) return;
    if (ownsGesture(target, content)) return;
    startPointer(event, false, true);
  };

  // While the content is at its top, the browser only scrolls it for upward and sideways
  // moves (`touch-action: pan-x pan-down`), so a downward one reaches the sheet as pointer
  // events. Browsers without `pan-down` (iOS Safari) are stopped from scrolling or
  // rubber-banding by cancelling the touch moves of a drag.
  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const update = () => content.toggleAttribute('data-at-top', content.scrollTop <= 0);
    const onTouchMove = (event: TouchEvent) => {
      const start = pointer.current;
      if (start.pending && start.fromContent && start.gesture === 'drag' && event.cancelable)
        event.preventDefault();
    };
    update();
    content.addEventListener('scroll', update, { passive: true });
    content.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => {
      content.removeEventListener('scroll', update);
      content.removeEventListener('touchmove', onTouchMove);
    };
  }, []);

  // A standard sheet isn't an overlay, so it lowers itself on Escape: a modal one closes
  // through React Aria's overlay (`ModalBottomSheet`).
  const onKeyDown = (event: KeyboardEvent) => {
    if (!standard || current !== 'expanded' || !hasLower) return;
    // Escape while a text is being composed cancels the composition, as in React Aria's overlays.
    if (event.key !== 'Escape' || isExiting || isInputMethodKey(event)) return;
    // React hands up the keys of an overlay opened from inside the sheet, through its portal.
    // Escape there is that overlay's own, whether or not it closes on it: never the sheet's.
    if (!(event.target instanceof Element) || !event.currentTarget.contains(event.target)) return;
    // Escape in a control whose popup is open (an autocomplete's list, which leaves focus in
    // its input) closes the popup, and lets the key through: the popup's alone.
    if (hasOpenPopup(event.target)) return;
    event.stopPropagation();
    setDetent('lower');
  };

  // A control that leaves with focus hands it to the first control (in a standard sheet, rather
  // than dropping it to the page), without its tooltip.
  useFocusAfterRemoval(panelRef, state.isOpen && !isExiting);

  const handleRef = useRef<HTMLDivElement>(null);
  usePeekInert(
    panelRef,
    contentRef,
    detentName === 'collapsed',
    peekHeight,
    () => handleRef.current ?? panelRef.current,
  );

  // The collapse button leaves once the sheet stops filling the window, so focus moves to the
  // handle (or the panel) first instead of dropping to the page.
  const collapseFromButton = () => {
    (handleRef.current ?? panelRef.current)?.focus({ preventScroll: true });
    setDetent('lower');
  };

  const { focusProps: handleFocusProps, isFocusVisible: handleFocusVisible } = useFocusRing();
  const exiting = isExiting || undefined;
  const dragging = (drag !== null && !dragClosing) || undefined;
  const handleLabel =
    current === 'lower' ? labels.expand : standard ? labels.collapse : labels.dismiss;
  // The sheet fills the window up to its top margin: 72px, or 56px above 640px wide.
  const topMargin = viewport.width > 640 ? 56 : 72;
  const fillsWindow =
    current === 'expanded' && viewport.height > 0 && height >= viewport.height - topMargin - 0.5;
  const showCloseButton = closeButton && fillsWindow && (!standard || hasLower);

  // A standard sheet is a non-modal dialog: no scrim, no focus trap, the page stays usable.
  const roleProps: HTMLAttributes<HTMLElement> = standard
    ? { role: 'dialog', tabIndex: -1 }
    : (overlayPanelProps ?? {});
  const panelProps = mergeProps(rest, roleProps, { onKeyDown });
  const zone = !dragHandle;
  const keyboardInset = useKeyboardInset();

  return (
    <div
      style={{ '--m3-sheet-keyboard-inset': `${keyboardInset}px`, ...style } as CSSProperties}
      className={styles.container({ class: cn(classNames?.container, className) })}
    >
      <div
        {...mergeProps(exitProps, {
          onTransitionEnd: (event: TransitionEvent<HTMLDivElement>) => {
            if (event.target === event.currentTarget && event.propertyName === 'translate')
              setSettleMotion(null);
          },
        })}
        ref={motionRef}
        data-exiting={exiting}
        data-dragging={dragging}
        data-lowering={lowering || undefined}
        data-settling={settleMotion ? '' : undefined}
        style={
          {
            '--m3-sheet-offset': `${offset}px`,
            ...(settleMotion && {
              transitionDuration: `${settleMotion.duration}ms`,
              transitionTimingFunction: settleMotion.easing,
            }),
          } as CSSProperties
        }
        className={styles.motion()}
      >
        <div
          {...panelProps}
          // Content drags listen in the capture phase: pressable content (list items, buttons)
          // stops its pointer events from bubbling.
          onPointerDownCapture={(event) => {
            panelProps.onPointerDownCapture?.(event);
            onContentPointerDown(event);
          }}
          onPointerMoveCapture={(event) => {
            panelProps.onPointerMoveCapture?.(event);
            if (pointer.current.fromContent) movePointer(event);
          }}
          onPointerUpCapture={(event) => {
            panelProps.onPointerUpCapture?.(event);
            if (pointer.current.fromContent) endPointer(event);
          }}
          onPointerCancelCapture={(event) => {
            panelProps.onPointerCancelCapture?.(event);
            if (pointer.current.fromContent) cancelPointer();
          }}
          onPointerDown={(event) => {
            panelProps.onPointerDown?.(event);
            if (zone && !pointer.current.fromContent) onZonePointerDown(event);
          }}
          onPointerMove={(event) => {
            panelProps.onPointerMove?.(event);
            if (zone && !pointer.current.fromContent) movePointer(event);
          }}
          onPointerUp={(event) => {
            panelProps.onPointerUp?.(event);
            if (zone && !pointer.current.fromContent) endPointer(event);
          }}
          onPointerCancel={(event) => {
            panelProps.onPointerCancel?.(event);
            if (zone && !pointer.current.fromContent) cancelPointer();
          }}
          ref={attachRef}
          // The component tokens' hooks (sheet-tokens.ts); `data-variant` is also public.
          data-tokens={mergeDataTokens('md-comp-sheet-bottom-docked', rest)}
          data-variant={variant}
          data-detent={detentName}
          data-exiting={exiting}
          data-dragging={dragging}
          className={styles.panel({ class: classNames?.panel })}
        >
          <TriggerContext value={null}>
            {dragHandle && (
              <div
                {...handleFocusProps}
                ref={handleRef}
                role="button"
                tabIndex={0}
                data-focus-visible={handleFocusVisible || undefined}
                aria-label={handleLabel}
                data-dragging={dragging}
                onPointerDown={(event) => startPointer(event, true)}
                onPointerMove={movePointer}
                onPointerUp={endPointer}
                onPointerCancel={cancelPointer}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    // Once for a key held down, as a button: its repeat went on to the next
                    // size, and closed a modal sheet it had just opened fully.
                    if (!event.repeat) cycle();
                  }
                }}
                className={styles.handle({ class: classNames?.handle })}
              >
                <span
                  data-slot="drag-handle"
                  className={styles.handleBar({ class: classNames?.handleBar })}
                />
              </div>
            )}
            {showCloseButton && (
              <div className={styles.closeRow({ class: classNames?.closeRow })}>
                <IconButton
                  variant="standard"
                  density={0}
                  icon={
                    standard ? (collapseIcon ?? <CollapseIcon />) : (closeIcon ?? <CloseIcon />)
                  }
                  aria-label={standard ? labels.collapse : labels.close}
                  onPress={standard ? collapseFromButton : close}
                  className={classNames?.close}
                />
              </div>
            )}
            <div
              ref={contentRef}
              data-can-rise={current === 'lower' || undefined}
              className={styles.content({ class: classNames?.content })}
            >
              {/* What an app puts inside is not this trigger's sheet: a modal sheet there
                  keeps its own open state. `Overlay` sees to it for a modal sheet; a standard
                  one is in the page, so it resets the triggers' contexts itself. */}
              <SheetTriggerContext value={null}>
                {typeof children === 'function' ? children({ close }) : children}
              </SheetTriggerContext>
            </div>
          </TriggerContext>
        </div>
      </div>
    </div>
  );
}
