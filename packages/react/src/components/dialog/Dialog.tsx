'use client';

import {
  Children,
  Fragment,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type RefObject,
  type CSSProperties,
  type DOMAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import {
  mergeProps,
  useDialog,
  useFocusRing,
  useModalOverlay,
  useObjectRef,
  useOverlayTrigger,
  type AriaDialogProps,
} from 'react-aria';
import { useOverlayTriggerState, type OverlayTriggerState } from 'react-stately';
import { useLabels } from '../labels/use-labels';
import { Overlay } from '../../primitives/Overlay';
import { DialogTriggerContext } from '../../primitives/OverlayTriggerContext';
import {
  TriggerContext,
  useTriggerProps,
  type TriggerContextValue,
} from '../../primitives/TriggerContext';
import { usePresence } from '../../primitives/use-presence';
import { useCloseOnBack } from '../../utils/close-on-back';
import { useTriggerOpenChange } from '../../utils/use-trigger-open-change';
import { closedByOverlayOptions, type ClosedBy } from '../../utils/closed-by';
import { cn } from '../../utils/cn';
import { tabbables } from '../../utils/focus';
import { useFirstFocus } from '../../utils/use-first-focus';
import { useFocusAfterRemoval } from '../../utils/use-focus-after-removal';
import { useSteadyRef } from '../../utils/use-steady-ref';
import { useWarnOnce } from '../../utils/warn-once';
import { DensityZeroButtons } from '../button/DensityZeroButtons';
import { IconButton } from '../icon-button/IconButton';
import { DIALOG_ROOT_STYLE, dialogStyles } from './dialog-styles';
import { padsInline } from './pads-inline';
import { mergeDataTokens } from '../../utils/merge-data-tokens';
import { withoutInputMethodKeys } from '../../utils/input-method';
import { useOpenSurface } from '../../utils/open-surface-store';
import { useNestedOverlayState } from '../../utils/overlay-nest';

/** Material Symbols "close" (Apache-2.0). */
function CloseIcon() {
  return (
    <svg viewBox="0 -960 960 960" fill="currentColor">
      <path d="m256-200-56-56 224-224-224-224 56-56 224 224 224-224 56 56-224 224 224 224-56 56-224-224-224 224Z" />
    </svg>
  );
}

/**
 * When a dialog fills the window (the M3 full-screen dialog): `never`, `always`, or
 * `compact` for windows narrower than 600px only, the M3 recommendation.
 */
export type DialogFullScreen = 'never' | 'always' | 'compact';

/**
 * How a basic dialog enters and leaves: `reveal`, the M3 dialog motion, or `scale`, the
 * original pop (a fade with a scale from 90%).
 */
export type DialogTransition = 'reveal' | 'scale';

/** Where a basic dialog sits in the window, keeping the spec's 56px margin on wider windows. */
export type DialogPlacement = 'center' | 'top' | 'bottom' | 'start' | 'end';

/**
 * What a full-screen dialog grows out of (a container transform): `"trigger"` for the
 * `DialogTrigger`'s button, an element such as a FAB, or a box in window coordinates.
 */
export type DialogOrigin = 'trigger' | Element | DOMRectReadOnly;

/** Where a container transform starts, measured from its origin. */
interface OriginBox {
  /** The origin's box and corners as a `clip-path` of the window. */
  clip: string;
  /** The origin's container colour; none when it has none, so the dialog's own is used. */
  color: string | undefined;
}

/** How browsers serialise a computed `transparent`. */
const TRANSPARENT = 'rgba(0, 0, 0, 0)';

/** A corner radius in px; a percentage resolves against the origin's shorter side. */
function cornerRadius(value: string, rect: DOMRectReadOnly): string {
  if (!value.endsWith('%')) return value || '0px';
  return `${(parseFloat(value) / 100) * Math.min(rect.width, rect.height)}px`;
}

/** The origin's box as insets from the window (the full-screen dialog's box). */
function measureOrigin(origin: Element | DOMRectReadOnly): OriginBox {
  const isElement = origin instanceof Element;
  const rect = isElement ? origin.getBoundingClientRect() : origin;
  const style = isElement ? getComputedStyle(origin) : null;
  const radius = cornerRadius(style?.borderTopLeftRadius ?? '0px', rect);
  const top = rect.top;
  const left = rect.left;
  const right = window.innerWidth - rect.right;
  const bottom = window.innerHeight - rect.bottom;
  const background = style?.backgroundColor ?? TRANSPARENT;
  return {
    clip: `inset(${top}px ${right}px ${bottom}px ${left}px round ${radius})`,
    color: background === TRANSPARENT ? undefined : background,
  };
}

/**
 * Calls `onOpened` once the enter motion has finished: every CSS transition running on the
 * scrim, the motion wrapper, the panel and the panel's parts when they first render. Styles
 * are read on the first frame, so the `@starting-style` transitions have begun. A transition
 * cut short (the dialog closes while entering) never finishes, so a dialog that closes early
 * doesn't report opening.
 */
function useOpened(
  scrimRef: RefObject<HTMLElement | null>,
  motionRef: RefObject<HTMLElement | null>,
  panelRef: RefObject<HTMLElement | null>,
  onOpened: (() => void) | undefined,
) {
  const latest = useRef(onOpened);
  useLayoutEffect(() => {
    latest.current = onOpened;
  });
  useEffect(() => {
    let active = true;
    const frame = requestAnimationFrame(() => {
      const panel = panelRef.current;
      const elements = [scrimRef.current, motionRef.current, panel, ...(panel?.children ?? [])];
      const transitions = elements.flatMap((element) => {
        if (!element || typeof element.getAnimations !== 'function') return [];
        // Reading a style starts the transitions that haven't started yet.
        void getComputedStyle(element).opacity;
        return element.getAnimations().filter((animation) => 'transitionProperty' in animation);
      });
      Promise.all(transitions.map((transition) => transition.finished)).then(
        () => {
          if (active) latest.current?.();
        },
        () => undefined,
      );
    });
    return () => {
      active = false;
      cancelAnimationFrame(frame);
    };
  }, [scrimRef, motionRef, panelRef]);
}

interface DialogPartsContextValue {
  titleProps: DOMAttributes<HTMLElement>;
  /** The id an alert dialog's description (`DialogContent`) takes. */
  contentProps: DOMAttributes<HTMLElement>;
  hasIcon: boolean;
  fullScreen: DialogFullScreen;
  close: () => void;
  /** `DialogContent` reports that it's there, so the dialog is described by it. */
  setHasContent: (has: boolean) => void;
  /** `DialogHeader` reports whether it holds the confirming action. */
  setHeaderAction: (has: boolean) => void;
  /** Full screen without a header action: `DialogActions` become a bottom bar. */
  bottomBar: boolean;
}

const DialogPartsContext = createContext<DialogPartsContextValue>({
  titleProps: {},
  contentProps: {},
  hasIcon: false,
  fullScreen: 'never',
  close: () => undefined,
  setHasContent: () => undefined,
  setHeaderAction: () => undefined,
  bottomBar: false,
});

export interface DialogTriggerProps {
  /** The trigger (a Button, IconButton, …) followed by the `Dialog`. */
  children: ReactNode;
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state when uncontrolled. @default false */
  defaultOpen?: boolean;
  /** Called when the dialog opens or closes. */
  onOpenChange?: (open: boolean) => void;
}

/**
 * Opens a `Dialog` from a button. The first child is the trigger (any button-like
 * component); the rest is the dialog.
 *
 * @example
 * <DialogTrigger>
 *   <Button>Delete</Button>
 *   <Dialog>…</Dialog>
 * </DialogTrigger>
 */
export function DialogTrigger({ children, open, defaultOpen, onOpenChange }: DialogTriggerProps) {
  const state = useOverlayTriggerState({ isOpen: open, defaultOpen, onOpenChange });
  const triggerRef = useRef<HTMLElement>(null);
  const { triggerProps, overlayProps } = useOverlayTrigger({ type: 'dialog' }, state, triggerRef);
  const triggerValue = useTriggerProps({
    ...(triggerProps as TriggerContextValue),
    ref: triggerRef,
  });
  const [trigger, ...dialog] = Children.toArray(children);
  return (
    <DialogTriggerContext value={{ state, overlayProps, triggerRef }}>
      <TriggerContext value={triggerValue}>{trigger}</TriggerContext>
      {dialog}
    </DialogTriggerContext>
  );
}

export interface DialogClassNames {
  /** The dimmed layer behind the dialog. */
  scrim?: string;
  /**
   * The fixed, full-window flex box that places the dialog. It pads 24px on compact windows
   * and 56px from the medium breakpoint, and `placement` sets its alignment, so alignment
   * classes here (`items-*`, `justify-*`) position the dialog anywhere within the spec's
   * margin, and padding classes change that margin.
   */
  positioner?: string;
  /** The dialog's surface: its colour, corners, padding, size and shadow. */
  panel?: string;
  /** The icon above the title. */
  icon?: string;
}

export interface DialogRenderProps {
  /** Closes the dialog. */
  close: () => void;
}

export interface DialogProps
  extends
    Omit<ComponentPropsWithRef<'div'>, 'children' | 'role'>,
    // `isEntering` is React Aria's own (3.53): the dialog runs its entrance itself.
    Omit<AriaDialogProps, 'role' | 'isEntering'> {
  /** Controlled open state, when not inside a `DialogTrigger`. */
  open?: boolean;
  /** Initial open state when uncontrolled, when not inside a `DialogTrigger`. @default false */
  defaultOpen?: boolean;
  /**
   * Called when the dialog opens or closes, inside a `DialogTrigger` too (beside the trigger's
   * own), so a component built on the dialog hears every way it closes.
   */
  onOpenChange?: (open: boolean) => void;
  /**
   * Basic dialogs are alert dialogs on the web (the spec): they need a decision, are
   * described by their `DialogContent`, and aren't dismissed by pressing outside. A dialog
   * that can be full screen is a `dialog`.
   * @default "alertdialog", or "dialog" when fullScreen isn't "never"
   */
  role?: 'dialog' | 'alertdialog';
  /**
   * How the user can close the dialog, as HTML's `<dialog closedby>`: `any` (Escape or a
   * press outside), `closerequest` (Escape only) or `none` (only its own buttons or the app).
   * @default "closerequest" for an alertdialog, "any" otherwise
   */
  closedBy?: ClosedBy;
  /**
   * Back closes the dialog (the browser's Back button, Android's back gesture, the iPhone's edge
   * swipe) through the same path as Escape, so a dialog that asks before closing asks on Back too;
   * `false` leaves Back to the page, for a dialog whose open state follows the route. Off when
   * `closedBy` is `"none"` unless set: with `closedBy="none"`, `closeOnBack` keeps Back on the
   * page, the dialog stays open and `onOpenChange` isn't called. A dialog still open after a Back
   * (it asked first, or `closedBy="none"`) takes the next Back once its history entry comes back,
   * at the next press, or key other than Escape; a Back before that leaves the page. A replace
   * that loads a new document from the dialog's entry (a router's replace that ends as a full
   * page load) is made from the page's own entry, so the page left isn't under the new one; in
   * a browser without the Navigation API, and in Firefox, the old page stays under it as a stop
   * for Back: turn `closeOnBack` off on a dialog whose action may leave that way.
   * @default true, or false when closedBy is "none"
   */
  closeOnBack?: boolean;
  /** Icon above the title (which is then centred). Decorative. Not shown in full screen. */
  icon?: ReactNode;
  /**
   * Fills the window, with a `DialogHeader` holding the close button, title and confirming
   * action instead of `DialogActions` (or with them as a bottom bar when the header has no
   * action). `compact`, the spec's recommendation, does so only below 600px; `always` fills
   * every window. @default "never"
   */
  fullScreen?: DialogFullScreen;
  /**
   * Grows the full-screen dialog out of this origin and shrinks it back into it on close,
   * the spec's container transform from a FAB: `"trigger"` (the `DialogTrigger`'s button),
   * an element, or a box in window coordinates. The clip, corners and container colour
   * move from the origin to the window on the slow spatial spring and the content fades
   * in; reduced motion keeps only the fades. Used only while the dialog is full screen.
   */
  origin?: DialogOrigin;
  /**
   * Where a basic dialog sits: centred (the spec's default) or against one side of the
   * window, keeping 24px from its edges on compact windows and 56px on wider ones. For any
   * other position, align it with `classNames.positioner` (for example
   * `"items-start justify-end"` for the top end corner). It also sets the motion's
   * direction: centred or at the top the dialog slides down and grows downward as it
   * enters, at the bottom up, and at the start or end along the x axis (mirrored in
   * right-to-left layouts).
   * @default "center"
   */
  placement?: DialogPlacement;
  children?: ReactNode | ((props: DialogRenderProps) => ReactNode);
  /**
   * Classes for the dialog's parts, merged over the library's: `scrim`, `positioner` (the
   * full-window box that places the dialog; align it anywhere with `items-*` and
   * `justify-*`), `panel` (the surface) and `icon`.
   */
  classNames?: DialogClassNames;
  /** Goes on the outermost element, with `className`. */
  style?: CSSProperties;
  /**
   * How a basic dialog enters and leaves. `reveal` is the M3 dialog motion: it slides 50px
   * away from the edge it sits against while its container grows from that edge, and its
   * headline and content, then its actions, fade in. `scale` is the library's original pop,
   * an extension beyond the M3 motion: the dialog fades in while it scales up from 90%, and
   * fades out while it scales to 95%, from the centre (`placement="center"`) or from the edge
   * it sits against. Either way reduced motion keeps only the fades and `instant` turns the
   * motion off. A full-screen dialog keeps its own motion and ignores it.
   * @default "reveal"
   */
  transition?: DialogTransition;
  /**
   * Skips the enter and exit motion: the dialog, its parts and the scrim appear and leave at
   * once, and the dialog leaves the document as soon as it closes. Reduced motion already
   * keeps only the fades. @default false
   */
  instant?: boolean;
  /**
   * Called when the dialog has finished opening: once its enter motion (the slide, the
   * container's growth and every part's fade) has ended, or right after it opens with
   * `instant`. Not called when it closes before then.
   */
  onOpened?: () => void;
  /**
   * Called when the dialog has finished closing: once its exit motion has ended and it has
   * left the document, or right after it closes with `instant`.
   */
  onClosed?: () => void;
}

/**
 * M3 basic dialog: a modal panel over a scrim, rendered in a portal that keeps the
 * surrounding theme. It's an alert dialog (described by its `DialogContent`). Focus moves
 * to its first interactive element (or one marked `autoFocus`), is contained, and is
 * restored on close; Escape closes it; the page behind does not scroll and is hidden from
 * assistive tech. Name it with a `DialogTitle` (or `aria-label`).
 *
 * It enters with the M3 dialog motion: it slides 50px away from the window edge it sits
 * against while its container grows from that edge, then its headline and content fade in,
 * then its actions; it leaves by fading its parts, sliding back and shrinking, then fading.
 * Any children take part: the actions phase is for `DialogActions` (or any child with
 * `data-slot="actions"`), and every other child fades in with the content. `onOpened` and
 * `onClosed` report the end of each motion; `instant` turns it off.
 *
 * `className` and `style` go on the outermost element, a full-window layer around the
 * positioner whose inline placement they can't move, so a layout class (`static`,
 * `overflow-hidden`, a transform) never hides, clips or stretches the dialog; style the
 * surface with `classNames.panel`. `ref` and other attributes go on the dialog panel.
 *
 * @example
 * <Dialog icon={<DeleteIcon />}>
 *   {({ close }) => (
 *     <>
 *       <DialogTitle>Delete 3 files?</DialogTitle>
 *       <DialogContent>They will be removed from all devices.</DialogContent>
 *       <DialogActions>
 *         <Button variant="text" onPress={close}>Cancel</Button>
 *         <Button variant="text" onPress={remove}>Delete</Button>
 *       </DialogActions>
 *     </>
 *   )}
 * </Dialog>
 */
export function Dialog({
  open,
  defaultOpen,
  onOpenChange,
  origin,
  onClosed,
  ...props
}: DialogProps) {
  const trigger = useContext(DialogTriggerContext);
  const ownState = useOverlayTriggerState({ isOpen: open, defaultOpen, onOpenChange });
  const state = trigger?.state ?? ownState;
  useTriggerOpenChange(trigger?.state.isOpen, onOpenChange);
  const { isPresent, isExiting, exitProps } = usePresence(state.isOpen, 'opacity', !props.instant);
  const onClosedRef = useRef(onClosed);
  useLayoutEffect(() => {
    onClosedRef.current = onClosed;
  });
  const wasPresent = useRef(isPresent);
  useEffect(() => {
    if (wasPresent.current && !isPresent) onClosedRef.current?.();
    wasPresent.current = isPresent;
  }, [isPresent]);
  // Back closes the dialog (docs/plans/close-on-back.md); called here, where the dialog is
  // mounted while closed too, so a page that arrives on a dialog's history entry listens.
  useCloseOnBack({
    open: state.isOpen && !isExiting,
    onClose: state.close,
    enabled: props.closeOnBack,
    closedBy: dialogDefaults(props).closedBy,
  });
  const usesOrigin = origin !== undefined && (props.fullScreen ?? 'never') !== 'never';
  // The origin is measured before the dialog is in the document (a layout effect, then a
  // synchronous re-render before paint), so the dialog's first style already starts on the
  // origin; and again as it closes, in case the origin moved. `box` is null when there's
  // nothing to measure (`"trigger"` outside a `DialogTrigger`).
  const [measured, setMeasured] = useState<{ box: OriginBox | null } | null>(null);
  if (!isPresent && measured !== null) setMeasured(null);
  const triggerRef = trigger?.triggerRef;
  const isOpen = state.isOpen;
  useLayoutEffect(() => {
    if (!usesOrigin || !isPresent) return;
    const target = origin === 'trigger' ? triggerRef?.current : origin;
    setMeasured({ box: target ? measureOrigin(target) : null });
  }, [usesOrigin, origin, triggerRef, isOpen, isPresent]);
  if (!isPresent || (usesOrigin && measured === null)) return null;
  return (
    <Overlay exiting={isExiting} modal>
      <DialogModal
        {...props}
        state={state}
        isExiting={isExiting}
        exitProps={exitProps}
        triggerOverlayProps={trigger?.overlayProps}
        originBox={usesOrigin ? (measured?.box ?? null) : null}
      />
    </Overlay>
  );
}

/**
 * The role and `closedBy` a dialog has when its props leave them out: a basic dialog is an
 * alert dialog, closed only by a close request, and a full-screen one a dialog closed any way.
 */
function dialogDefaults({
  role,
  closedBy,
  fullScreen = 'never',
}: Pick<DialogProps, 'role' | 'closedBy' | 'fullScreen'>): {
  role: 'dialog' | 'alertdialog';
  closedBy: ClosedBy;
} {
  const resolved = role ?? (fullScreen === 'never' ? 'alertdialog' : 'dialog');
  return {
    role: resolved,
    closedBy: closedBy ?? (resolved === 'alertdialog' ? 'closerequest' : 'any'),
  };
}

function DialogModal({
  state,
  isExiting,
  exitProps,
  triggerOverlayProps,
  originBox,
  role: roleProp,
  closedBy,
  closeOnBack: _closeOnBack,
  icon,
  fullScreen = 'never',
  placement = 'center',
  instant = false,
  transition = 'reveal',
  onOpened,
  children,
  className,
  classNames,
  style,
  ref,
  ...rest
}: Omit<DialogProps, 'open' | 'defaultOpen' | 'onOpenChange' | 'onClosed'> & {
  state: OverlayTriggerState;
  isExiting: boolean;
  exitProps: ReturnType<typeof usePresence>['exitProps'];
  triggerOverlayProps?: { id?: string };
  originBox: OriginBox | null;
}) {
  const { role, closedBy: effectiveClosedBy } = dialogDefaults({
    role: roleProp,
    closedBy,
    fullScreen,
  });
  const attachRef = useObjectRef(ref as Ref<HTMLDivElement>);
  // What's below runs as the dialog opens, not again whenever the app passes another ref.
  const panelRef = useSteadyRef(attachRef);
  const motionRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  useOpened(scrimRef, motionRef, panelRef, onOpened);
  const [hasContent, setHasContent] = useState(false);
  const [headerAction, setHeaderAction] = useState(false);
  const { modalProps, underlayProps } = useModalOverlay(
    closedByOverlayOptions(effectiveClosedBy, isExiting),
    useNestedOverlayState(state),
    panelRef,
  );
  useOpenSurface('modal', panelRef);
  const { dialogProps, titleProps, contentProps } = useDialog({ ...rest, role }, panelRef);
  // An alert dialog is described by its content; leave the reference out when there's none.
  const describedBy =
    rest['aria-describedby'] ?? (hasContent ? dialogProps['aria-describedby'] : undefined);

  // The spec: "focus should automatically land on the first interactive element within the
  // dialog", not on the panel `useDialog` focuses. A scrolling `DialogContent` is focusable
  // (so the keyboard can scroll it) but isn't a control. When that element is one of the
  // actions, focus goes to the least destructive one (`leastDestructiveAction`).
  useFirstFocus(panelRef, leastDestructiveAction);
  // A control that leaves with focus (a step's buttons replaced) hands it to the control the
  // initial focus would take, rather than React Aria's scope opening its tooltip a frame later.
  useFocusAfterRemoval(panelRef, !isExiting, leastDestructiveAction);

  const hasIcon = fullScreen !== 'always' && icon !== undefined && icon !== null;
  const bottomBar = fullScreen !== 'never' && !headerAction;
  const origin = originBox !== null;
  const styles = dialogStyles({
    hasIcon,
    fullScreen,
    placement,
    bottomBar,
    origin,
    instant,
    transition,
  });
  const exiting = isExiting || undefined;

  return (
    <>
      <div
        ref={scrimRef}
        aria-hidden="true"
        data-exiting={exiting}
        className={styles.scrim({ class: classNames?.scrim })}
      />
      <div style={{ ...style, ...DIALOG_ROOT_STYLE }} className={styles.root({ class: className })}>
        <div {...underlayProps} className={styles.positioner({ class: classNames?.positioner })}>
          <div
            {...exitProps}
            ref={motionRef}
            data-exiting={exiting}
            style={
              originBox
                ? ({
                    '--m3-dialog-origin': originBox.clip,
                    ...(originBox.color ? { '--m3-dialog-origin-color': originBox.color } : {}),
                  } as CSSProperties)
                : undefined
            }
            className={styles.motion()}
          >
            <div
              {...mergeProps(
                rest,
                triggerOverlayProps ?? {},
                withoutInputMethodKeys(modalProps),
                dialogProps,
              )}
              aria-describedby={describedBy}
              ref={attachRef}
              data-exiting={exiting}
              // The component tokens' hook (dialog-tokens.ts).
              data-tokens={mergeDataTokens('md-comp-dialog', rest)}
              data-full-screen={fullScreen === 'never' ? undefined : fullScreen}
              data-origin={origin || undefined}
              className={styles.panel({
                ownPadding: padsInline(classNames?.panel),
                class: [transition === 'reveal' && styles.parts(), classNames?.panel],
              })}
            >
              <DialogPartsContext
                value={{
                  titleProps,
                  contentProps,
                  hasIcon,
                  fullScreen,
                  close: state.close,
                  setHasContent,
                  setHeaderAction,
                  bottomBar,
                }}
              >
                {hasIcon && (
                  <span
                    aria-hidden="true"
                    data-slot="icon"
                    className={styles.icon({
                      class: cn(fullScreen === 'compact' && 'max-medium:hidden', classNames?.icon),
                    })}
                  >
                    {icon}
                  </span>
                )}
                {typeof children === 'function' ? children({ close: state.close }) : children}
              </DialogPartsContext>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export type DialogTitleProps = ComponentPropsWithRef<'h2'>;

/**
 * The dialog's headline; it also names the dialog for assistive tech. In a dialog that can
 * be full screen, use `DialogHeader` instead.
 */
export function DialogTitle({ className, ...props }: DialogTitleProps) {
  const { titleProps, hasIcon } = useContext(DialogPartsContext);
  return (
    <h2
      {...mergeProps(titleProps, props)}
      data-slot="title"
      className={dialogStyles({ hasIcon }).title({ class: className })}
    />
  );
}

export interface DialogHeaderClassNames {
  /** The header row; `className` is merged here too. */
  root?: string;
  /** The close button. */
  close?: string;
  /** The headline. */
  title?: string;
}

/** Words a {@link DialogHeader} announces. */
export interface DialogHeaderLabels {
  /** The full-screen close button's name. @default "Close" */
  close: string;
}

const DEFAULT_HEADER_LABELS: DialogHeaderLabels = { close: 'Close' };

export interface DialogHeaderProps extends Omit<ComponentPropsWithRef<'div'>, 'title'> {
  /** The headline; it names the dialog. */
  children: ReactNode;
  /**
   * Words the header announces, with English defaults. A {@link LabelsProvider} sets them for the
   * whole app.
   */
  labels?: Partial<DialogHeaderLabels>;
  /**
   * The confirming action, usually a text `Button` ("Save"). Shown in full screen only;
   * without it, a full-screen dialog shows its `DialogActions` as a bottom bar.
   */
  action?: ReactNode;
  /** A 1px `outline-variant` divider under the full-screen header. @default false */
  divider?: boolean;
  /**
   * Disables the full-screen close button, e.g. while the confirming action is saving, so the
   * dialog can't be left halfway. Pair it with the `Dialog`'s `closedBy="none"` to keep Escape
   * from closing it too. @default false
   */
  closeDisabled?: boolean;
  /** Replaces the full-screen close button's icon. */
  closeIcon?: ReactElement;
  /** Classes for each part, by slot. */
  classNames?: DialogHeaderClassNames;
}

/**
 * The headline of a dialog that can be full screen. In full screen it is the M3 full-screen
 * dialog's header: a close icon button, the headline and the confirming action. Otherwise
 * it is a plain `DialogTitle`, and the dialog's `DialogActions` carry the actions.
 *
 * @example
 * <Dialog fullScreen="compact">
 *   <DialogHeader action={<Button variant="text" onPress={save}>Save</Button>}>
 *     Edit name
 *   </DialogHeader>
 *   <DialogContent>…</DialogContent>
 *   <DialogActions>…</DialogActions>
 * </Dialog>
 */
export function DialogHeader({
  children,
  labels: labelsProp,
  action,
  divider = false,
  closeDisabled = false,
  closeIcon,
  className,
  classNames,
  ...props
}: DialogHeaderProps) {
  const labels = useLabels('DialogHeader', DEFAULT_HEADER_LABELS, labelsProp);
  const { titleProps, hasIcon, fullScreen, close, setHeaderAction } =
    useContext(DialogPartsContext);
  const hasAction = action !== undefined;
  useLayoutEffect(() => {
    setHeaderAction(hasAction);
    return () => setHeaderAction(false);
  }, [hasAction, setHeaderAction]);
  const styles = dialogStyles({ hasIcon, fullScreen, divider });
  return (
    <div {...props} className={styles.header({ class: cn(classNames?.root, className) })}>
      {fullScreen !== 'never' && (
        <IconButton
          variant="standard"
          density={0}
          icon={closeIcon ?? <CloseIcon />}
          aria-label={labels.close}
          disabled={closeDisabled}
          onPress={close}
          className={styles.headerButton({ class: cn(styles.close(), classNames?.close) })}
        />
      )}
      <h2 {...titleProps} data-slot="title" className={styles.title({ class: classNames?.title })}>
        {children}
      </h2>
      {fullScreen !== 'never' && action !== undefined && (
        <div className={styles.headerButton()}>
          <DensityZeroButtons>{action}</DensityZeroButtons>
        </div>
      )}
    </div>
  );
}

export interface DialogContentProps extends ComponentPropsWithRef<'div'> {
  /**
   * The basic dialog's optional dividers: 1px `outline-variant` lines across the panel
   * above and below the content, e.g. around a scrolling list. Not drawn in full screen.
   * @default false
   */
  dividers?: boolean;
}

/**
 * Whether an element's content is taller than its box, from a `ResizeObserver` on it and
 * its children (so it is measured only when a size changes).
 */
function useOverflows(ref: RefObject<HTMLElement | null>) {
  const [overflows, setOverflows] = useState(false);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() =>
      setOverflows(element.scrollHeight > element.clientHeight + 1),
    );
    observer.observe(element);
    for (const child of element.children) observer.observe(child);
    return () => observer.disconnect();
  }, [ref]);
  return overflows;
}

/**
 * The dialog's supporting text or content; scrolls when the dialog is too tall. It describes
 * an alert dialog. While it scrolls it is focusable (with a focus ring), so the keyboard can
 * scroll it (`data-scrollable`); the dialog's initial focus still goes to its first control.
 */
export function DialogContent({ className, dividers = false, ref, ...props }: DialogContentProps) {
  const { fullScreen, contentProps, setHasContent } = useContext(DialogPartsContext);
  const contentRef = useObjectRef(ref as Ref<HTMLDivElement>);
  const overflows = useOverflows(contentRef);
  const { isFocusVisible, focusProps } = useFocusRing();
  useLayoutEffect(() => {
    setHasContent(true);
    return () => setHasContent(false);
  }, [setHasContent]);
  return (
    <div
      {...mergeProps(contentProps, overflows ? focusProps : {}, props)}
      ref={contentRef}
      tabIndex={props.tabIndex ?? (overflows ? 0 : undefined)}
      data-scrollable={overflows || undefined}
      data-focus-visible={(overflows && isFocusVisible) || undefined}
      data-slot="content"
      className={dialogStyles({ fullScreen, dividers }).content({
        ownPadding: padsInline(className),
        class: className,
      })}
    />
  );
}

export type DialogActionsProps = ComponentPropsWithRef<'div'>;

/** The elements among `children`, counting a fragment's children rather than the fragment. */
function countActions(children: ReactNode): number {
  let count = 0;
  Children.forEach(children, (child) => {
    if (!isValidElement<{ children?: ReactNode }>(child)) return;
    count += child.type === Fragment ? countActions(child.props.children) : 1;
  });
  return count;
}

/** `children` as a flat list, with fragments' children in place of the fragments. */
function flatChildren(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? flatChildren(child.props.children)
      : [child],
  );
}

/**
 * Where a dialog's initial focus goes when its first interactive element is one of its
 * actions: the dismissive, least destructive action (the WAI-ARIA alert dialog pattern:
 * "focus the least destructive action"). That's the first action in source order, which is
 * the row's first button on one line and its last when stacked, since stacked actions are
 * rendered with the confirming action on top. The row says which (`data-stacked`) in the
 * same render that reorders it, so the rule holds whenever the dialog takes focus, before
 * or after the actions stack.
 */
export function leastDestructiveAction(first: HTMLElement): HTMLElement {
  const row = first.closest<HTMLElement>('[data-slot="actions"]');
  if (!row) return first;
  const actions = tabbables(row);
  return (row.hasAttribute('data-stacked') ? actions.at(-1) : actions[0]) ?? first;
}

/**
 * Whether the actions are stacked: they don't fit on one line, and the layout lets them
 * stack (`--m3-dialog-actions-stack`, off in the full-screen bottom bar). Measured on mount
 * and on every resize of the row or a button. Switching reorders the buttons, and moving
 * the focused one drops focus to the page, so it's focused again.
 */
function useStackedActions(ref: RefObject<HTMLDivElement | null>) {
  const [stacked, setStacked] = useState(false);
  const current = useRef(false);
  // The button with focus, kept until focus moves somewhere else.
  const focused = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const row = ref.current;
    if (!row) return;
    const measure = () => {
      // A hidden row (the header carries the confirming action) keeps its order.
      if (row.clientWidth === 0) return;
      const style = getComputedStyle(row);
      const items = [...row.children] as HTMLElement[];
      const gap = parseFloat(style.columnGap) || 0;
      const room =
        row.clientWidth -
        (parseFloat(style.paddingLeft) || 0) -
        (parseFloat(style.paddingRight) || 0);
      const needed =
        items.reduce((sum, item) => sum + item.offsetWidth, 0) + gap * (items.length - 1);
      const next =
        style.getPropertyValue('--m3-dialog-actions-stack').trim() === '1' &&
        items.length > 1 &&
        needed > room + 0.5;
      if (next === current.current) return;
      current.current = next;
      setStacked(next);
    };
    const onFocusIn = (event: FocusEvent) => {
      if (event.target instanceof HTMLElement) focused.current = event.target;
    };
    const onFocusOut = (event: FocusEvent) => {
      if (event.relatedTarget !== null) focused.current = null;
    };
    row.addEventListener('focusin', onFocusIn);
    row.addEventListener('focusout', onFocusOut);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(row);
    for (const item of row.children) observer?.observe(item);
    measure();
    return () => {
      row.removeEventListener('focusin', onFocusIn);
      row.removeEventListener('focusout', onFocusOut);
      observer?.disconnect();
    };
  }, [ref]);
  useLayoutEffect(() => {
    const element = focused.current;
    const active = element?.ownerDocument.activeElement;
    if (element?.isConnected && (!active || active === element.ownerDocument.body)) element.focus();
  }, [stacked]);
  return stacked;
}

/**
 * Row of actions at the end of the dialog, 8px apart. Put the confirming action last:
 * when the actions do not fit on one line they stack with it on top (M3: "Confirming
 * actions appear above dismissive actions"). Stacked, the buttons are rendered in that
 * visual order, so Tab and screen readers reach the confirming action first, top to bottom,
 * as they reach the dismissive one first in a row. When the actions are the dialog's first
 * controls, its initial focus goes to the dismissive action, stacked (the bottom one) or
 * not: the least destructive choice, as the WAI-ARIA alert dialog pattern asks; a stack
 * that forms or unforms later keeps focus where it is. While the dialog is full screen they're
 * hidden when `DialogHeader` carries the confirming action, and otherwise form the spec's
 * 56px bottom action bar. Use at most two actions (the spec); in development it warns once
 * when it holds more.
 */
export function DialogActions({ className, children, ref, ...props }: DialogActionsProps) {
  const { fullScreen, bottomBar } = useContext(DialogPartsContext);
  const actionCount = countActions(children);
  useWarnOnce(
    actionCount > 2,
    `[@windmorph/react] DialogActions holds ${actionCount} actions; M3 dialogs have at most two ` +
      '(no third such as "Learn more"). Show more inline, or before the dialog opens.',
  );
  const rowRef = useObjectRef(ref);
  const stacked = useStackedActions(rowRef);
  return (
    <div
      {...props}
      ref={rowRef}
      data-slot="actions"
      data-stacked={stacked || undefined}
      className={dialogStyles({ fullScreen, bottomBar }).actions({ class: className })}
    >
      {/* The same keys either way, so switching moves the buttons rather than remounting them. */}
      {stacked ? flatChildren(children).reverse() : flatChildren(children)}
    </div>
  );
}
