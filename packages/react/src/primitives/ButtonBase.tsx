'use client';

import {
  useContext,
  useEffect,
  type RefObject,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  type KeyboardEvent,
  type PointerEvent,
  type Ref,
} from 'react';
import {
  mergeProps,
  useButton,
  useLink,
  useObjectRef,
  useToggleButton,
  useToggleButtonGroupItem,
  type PressEvents,
} from 'react-aria';
import { useToggleState, type ToggleGroupState } from 'react-stately';
import { isDraggedAttribute } from '../utils/dragged-attribute';
import { routedHref } from '../utils/routed-href';
import { isLinkProps } from '../utils/link-props';
import { LinkElement, useLinkElement } from './link-element';
import { ToggleGroupStateContext } from './ToggleGroupStateContext';
import { TriggerContext, useMergedRef } from './TriggerContext';
import { useFocusHandOver } from './use-focus-hand-over';
import { useM3Interaction } from './use-m3-interaction';

export { ToggleGroupStateContext };

type PressHandlers = Pick<
  PressEvents,
  'onPress' | 'onPressStart' | 'onPressEnd' | 'onPressChange' | 'onPressUp'
> & {
  /** Don't move focus to the element on press (set by menu triggers). @default false */
  preventFocusOnPress?: boolean;
};

export interface ButtonBaseRenderState {
  isSelected: boolean;
}

interface ButtonBaseCommonProps extends PressHandlers {
  /** Disables the element: it can't be pressed or focused, and shows the disabled style. @default false */
  disabled?: boolean;
  /** Classes for the root element, merged with `classNames.root`; consumer classes win. */
  className?: string;
  /** Inline styles for the root element. */
  style?: CSSProperties;
  /**
   * The element is being dragged (e.g. a card picked up to move it): sets `data-dragged`
   * for the dragged state layer. A consumer's own `data-dragged` attribute counts too.
   * @default false
   */
  dragged?: boolean;
  /** Content, or a function of the selection state (e.g. to swap a toggle's icon). */
  children?: ReactNode | ((state: ButtonBaseRenderState) => ReactNode);
}

/**
 * The pending state `Button` and `IconButton` build on. It isn't part of the other props types,
 * so components that extend them (FABs, chips, cards) don't inherit it; pass it to `ButtonBase`
 * alongside them.
 */
export interface ButtonBasePendingProps {
  /**
   * An action started by the element is running: presses are blocked (`onPress`, `onClick`,
   * Enter and Space do nothing, no hover or pressed state), but the element stays focusable and
   * in the Tab order, unlike `disabled`. Sets `aria-disabled="true"` and `data-pending`; a
   * submit button renders `type="button"` meanwhile, so the form isn't submitted again, and a
   * link keeps its `href` with its navigation prevented. `disabled` wins when both are set.
   * A toggle ignores it.
   * @default false
   */
  pending?: boolean;
}

/** The soft-disabled state of `Button` and `IconButton`, kept apart as {@link ButtonBasePendingProps} is. */
export interface ButtonBaseSoftDisabledProps {
  /**
   * Looks disabled and does nothing when pressed (`onPress`, `onClick`, Enter, Space and a form's
   * submission), but keeps its place in the Tab order, its focus ring, its tooltip and its
   * description, and is announced as unavailable (`aria-disabled="true"`). A link goes nowhere, and
   * a toggle keeps its selection. `disabled` wins when both are set.
   * @default false
   */
  softDisabled?: boolean;
}

type OwnKeys = keyof ButtonBaseCommonProps | 'color';

export interface ButtonBaseActionProps
  extends ButtonBaseCommonProps, Omit<ComponentPropsWithoutRef<'button'>, OwnKeys> {
  /** Ref to the root `<button>` element. */
  ref?: Ref<HTMLButtonElement>;
  /** The element rendered: a native `<button>`. @default "button" */
  as?: 'button';
  /**
   * The value a submit button sends with its form, under its `name`. On a toggle (`toggle`)
   * it's a `string` naming the button in a selection group instead, required to take part in
   * the group's selection.
   */
  value?: ComponentPropsWithoutRef<'button'>['value'];
  /** Renders a link (`<a>`) instead of a button. */
  href?: undefined;
  /** Renders the app's own link, such as `next/link`, instead of a button. */
  render?: undefined;
  /** Makes the button a toggle (`aria-pressed`) with `selected` and `onSelectedChange`. @default false */
  toggle?: false;
}

/**
 * A `div` with `role="button"`, for pressable containers whose content a `<button>` may
 * not hold (headings, images, block layout), such as clickable cards.
 */
export interface ButtonBaseDivActionProps
  extends ButtonBaseCommonProps, Omit<ComponentPropsWithoutRef<'div'>, OwnKeys> {
  /** Ref to the root `<div>` element. */
  ref?: Ref<HTMLDivElement>;
  /** Renders a `div` with `role="button"`, for content a `<button>` may not hold. */
  as: 'div';
  /** Renders a link (`<a>`) instead of a button. */
  href?: undefined;
  /** Renders the app's own link, such as `next/link`, instead of a button. */
  render?: undefined;
  /** Makes the button a toggle (`aria-pressed`) with `selected` and `onSelectedChange`. @default false */
  toggle?: false;
}

export interface ButtonBaseLinkProps
  extends ButtonBaseCommonProps, Omit<ComponentPropsWithoutRef<'a'>, OwnKeys | 'href'> {
  /** Ref to the root `<a>` element. */
  ref?: Ref<HTMLAnchorElement>;
  /**
   * Renders a link to this address. Inside `NextRouterProvider` it is drawn by `next/link`, and
   * inside a `LinkProvider` by the app's link; otherwise it's an `<a>`, opened through React Aria's
   * `RouterProvider` when one is set. For the link's own options use `render`.
   */
  href: string;
  /** Renders the app's own link instead of `href`. */
  render?: undefined;
  /** Makes the button a toggle (`aria-pressed`) with `selected` and `onSelectedChange`. @default false */
  toggle?: false;
}

/** A link drawn by the app's own link element, which holds the address and the router's options. */
export interface ButtonBaseRenderProps extends Omit<ButtonBaseLinkProps, 'href' | 'render'> {
  /** The element in `render` has the address. */
  href?: undefined;
  /**
   * The app's own link, such as `<Link href="/trips" prefetch={false} />` from `next/link`. It is
   * drawn with this component's look and content, and navigates with all of its own options.
   */
  render: ReactElement;
}

export interface ButtonBaseToggleProps
  extends
    ButtonBaseCommonProps,
    Omit<ComponentPropsWithoutRef<'button'>, OwnKeys | 'aria-pressed' | 'onChange'> {
  /** Ref to the root `<button>` element. */
  ref?: Ref<HTMLButtonElement>;
  /** Renders a link (`<a>`) instead of a button. */
  href?: undefined;
  /** Renders the app's own link, such as `next/link`, instead of a button. */
  render?: undefined;
  /** Makes the button a toggle (`aria-pressed`). */
  toggle: true;
  /** Identifies the button in a selection group; required to take part in its selection. */
  value?: string;
  /** Controlled selection. Ignored inside a selection group. */
  selected?: boolean;
  /** Initial selection when uncontrolled. */
  defaultSelected?: boolean;
  /** Called with the new selection when the user toggles the button. */
  onSelectedChange?: (selected: boolean) => void;
}

export type ButtonBaseProps =
  | ButtonBaseActionProps
  | ButtonBaseDivActionProps
  | ButtonBaseLinkProps
  | ButtonBaseRenderProps
  | ButtonBaseToggleProps;

type HeldProps = ButtonBasePendingProps & ButtonBaseSoftDisabledProps;

function splitProps<T extends ButtonBaseCommonProps & HeldProps>(props: T) {
  const {
    disabled = false,
    pending: pendingProp = false,
    softDisabled: softDisabledProp = false,
    className,
    style,
    children,
    onPress,
    onPressStart,
    onPressEnd,
    onPressChange,
    onPressUp,
    preventFocusOnPress,
    dragged,
    ...dom
  } = props;
  const consumerDragged = (dom as Record<string, unknown>)['data-dragged'];
  // `disabled` wins: a disabled element is natively disabled even while its action runs.
  const pending = pendingProp && !disabled;
  const softDisabled = softDisabledProp && !disabled;
  return {
    disabled,
    pending,
    softDisabled,
    /** Presses, hover and the pressed state are off: disabled, soft-disabled or pending. */
    blocked: disabled || softDisabled || pending,
    // Our `data-*` attributes are spread last, so a consumer's `data-dragged` feeds the state.
    isDragged: dragged ?? isDraggedAttribute(consumerDragged),
    element: { className, style },
    children,
    // React Aria options, not DOM attributes: they go to the press hooks.
    press: { onPress, onPressStart, onPressEnd, onPressChange, onPressUp, preventFocusOnPress },
    dom,
  };
}

/**
 * While a submit button is pending it renders `type="button"`, but a form left without a submit
 * button still submits on Enter in its only field (HTML's implicit submission). This stops a
 * submission with no submitter (or this button) before it reaches React or the browser, so
 * Enter doesn't send the form again; another submit button of the form still works.
 */
function useBlockImplicitSubmit(ref: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const button = ref.current;
    const form = button instanceof HTMLButtonElement ? button.form : null;
    if (!enabled || !form) return;
    const block = (event: Event) => {
      // A plain `Event` (no `submitter`) counts as implicit too.
      const submitter = (event as Partial<SubmitEvent>).submitter;
      if (submitter && submitter !== button) return;
      event.preventDefault();
      event.stopPropagation();
    };
    form.addEventListener('submit', block, true);
    return () => form.removeEventListener('submit', block, true);
  }, [ref, enabled]);
}

/**
 * Enter and Space on a held element end there, as they do on an enabled one: a pressable card around
 * it would take them for its own. Space on a link still scrolls the page.
 */
function holdKeys(event: KeyboardEvent<HTMLElement>) {
  if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return;
  event.stopPropagation();
  if (event.key === 'Enter' || event.currentTarget.tagName !== 'A') event.preventDefault();
}

/**
 * What a held element (pending or soft-disabled) changes on top of the blocked hooks' props (React
 * Aria's pending `Button`): it stays focusable (React Aria's `isDisabled` would make a `<button>`
 * natively disabled and drop its tab stop) and says it's unavailable with `aria-disabled`. A
 * pending one keeps the enabled look; a soft-disabled one has the disabled look (`data-disabled`).
 */
function heldAttributes(
  { pending, softDisabled }: { pending: boolean; softDisabled: boolean },
  dom: { tabIndex?: number | undefined },
) {
  if (!pending && !softDisabled) return {};
  return {
    disabled: undefined,
    tabIndex: dom.tabIndex ?? 0,
    'aria-disabled': true as const,
    'data-disabled': softDisabled || undefined,
    ...(pending && { 'data-pending': true as const }),
  };
}

/** A press on a held element ends there too, as one on an enabled element does. */
const holdPress = (event: PointerEvent<HTMLElement>) => event.stopPropagation();

/** The app's props of an element: a held one takes no click, and a press or its keys end on it. */
function heldProps<T extends object>(dom: T, held: boolean): T {
  if (!held) return dom;
  return mergeProps(
    { ...dom, onClick: undefined },
    { onKeyDown: holdKeys, onPointerDown: holdPress },
  ) as T;
}

/**
 * The place a consumer gives an element in the Tab order: React Aria always sets its own (0), so
 * `tabIndex={-1}` for a button a list's arrow keys reach was dropped. A disabled one has none.
 */
function ownTabIndex(dom: { tabIndex?: number | undefined }, disabled: boolean) {
  return dom.tabIndex === undefined ? {} : { tabIndex: disabled ? undefined : dom.tabIndex };
}

const renderChildren = (children: ButtonBaseCommonProps['children'], isSelected: boolean) =>
  typeof children === 'function' ? children({ isSelected }) : children;

function ActionBase(props: (ButtonBaseActionProps | ButtonBaseDivActionProps) & HeldProps) {
  const { ref, as: elementType = 'button', ...rest } = props;
  const type =
    elementType === 'button' ? ((rest as ButtonBaseActionProps).type ?? 'button') : undefined;
  const split = splitProps(rest);
  const { disabled, pending, softDisabled, blocked, isDragged, element, children, press } = split;
  const domRest = heldProps(split.dom, pending || softDisabled);
  const domRef = useObjectRef(ref as Ref<HTMLElement>);
  const { buttonProps, isPressed } = useButton(
    { ...press, type, isDisabled: blocked, elementType },
    domRef,
  );
  const { interactionProps, dataAttributes } = useM3Interaction(
    { isDisabled: blocked, isPressed, isDragged },
    domRef,
  );
  useBlockImplicitSubmit(domRef, pending && type === 'submit');
  const elementProps = {
    ...mergeProps(domRest, buttonProps, interactionProps),
    ...dataAttributes,
    ...ownTabIndex(domRest, disabled),
    ...heldAttributes(split, domRest),
    // Enter in a form's field would submit it again through a pending submit button.
    ...(pending && type === 'submit' ? { type: 'button' as const } : {}),
    ...element,
  };
  return elementType === 'div' ? (
    <div {...elementProps} ref={domRef as Ref<HTMLDivElement>}>
      {renderChildren(children, false)}
    </div>
  ) : (
    <button {...elementProps} ref={domRef as Ref<HTMLButtonElement>}>
      {renderChildren(children, false)}
    </button>
  );
}

function LinkBase({
  ref,
  href,
  render,
  ...props
}: (ButtonBaseLinkProps | ButtonBaseRenderProps) & HeldProps) {
  const split = splitProps(props);
  const { disabled, pending, softDisabled, blocked, isDragged, element, children, press, dom } =
    split;
  const domRest = heldProps(dom, pending || softDisabled);
  const domRef = useObjectRef(ref);
  const attach = useFocusHandOver(domRef);
  // Neither kind of disabled link has an address: a middle click or "Open in new tab" would go there.
  const goesNowhere = disabled || softDisabled;
  const link = useLinkElement({ render, href, disabled: goesNowhere, download: dom.download });
  const { linkProps, isPressed } = useLink(
    // While blocked, the press hook prevents a click's navigation. The app's own link navigates by
    // itself: given the `href` too, React Aria would as well.
    { ...press, href: link.routed ? undefined : href, isDisabled: blocked, elementType: 'a' },
    domRef,
  );
  const { interactionProps, dataAttributes } = useM3Interaction(
    { isDisabled: blocked, isPressed, isDragged },
    domRef,
  );
  return (
    <LinkElement
      {...mergeProps(domRest, linkProps, interactionProps)}
      {...dataAttributes}
      {...ownTabIndex(domRest, disabled)}
      {...heldAttributes(split, domRest)}
      {...element}
      // A pending link stays a link (role and tab stop); only a disabled one, soft or not, drops
      // `href`, and keeps the role an `a` loses without one, so it can still be named. The address
      // is the router's (a `RouterProvider`'s `useHref`), not the raw `href` (2026-11-16).
      href={goesNowhere ? undefined : routedHref(linkProps)}
      {...(goesNowhere && dom.role === undefined && { role: 'link' })}
      link={link}
      ref={attach}
    >
      {renderChildren(children, false)}
    </LinkElement>
  );
}

function ToggleBase({
  ref,
  type = 'button',
  selected,
  defaultSelected,
  onSelectedChange,
  toggle,
  ...props
}: ButtonBaseToggleProps & ButtonBaseSoftDisabledProps) {
  const split = splitProps(props);
  const { disabled, softDisabled, blocked, isDragged, element, children, press } = split;
  const dom = heldProps(split.dom, softDisabled);
  const domRef = useObjectRef(ref);
  const options = {
    ...press,
    type,
    isDisabled: blocked,
    isSelected: selected,
    defaultSelected,
    onChange: onSelectedChange,
    elementType: 'button' as const,
  };
  const state = useToggleState(options);
  const { buttonProps, isPressed, isSelected } = useToggleButton(options, state, domRef);
  const { interactionProps, dataAttributes } = useM3Interaction(
    { isDisabled: blocked, isPressed, isSelected, isDragged },
    domRef,
  );
  return (
    <button
      {...mergeProps(dom, buttonProps, interactionProps)}
      {...dataAttributes}
      {...ownTabIndex(dom, disabled)}
      {...heldAttributes(split, dom)}
      {...element}
      ref={domRef}
    >
      {renderChildren(children, isSelected)}
    </button>
  );
}

function GroupItemBase({
  ref,
  type = 'button',
  value,
  state,
  ...props
}: Omit<ButtonBaseToggleProps, 'selected' | 'defaultSelected' | 'onSelectedChange' | 'toggle'> &
  ButtonBaseSoftDisabledProps & {
    value: string;
    state: ToggleGroupState;
  }) {
  // A disabled group wins over a button's own `softDisabled`, as its `disabled` does.
  const split = splitProps({ ...props, disabled: Boolean(props.disabled) || state.isDisabled });
  const { disabled, softDisabled, blocked, isDragged, element, children, press } = split;
  const dom = heldProps(split.dom, softDisabled);
  const domRef = useObjectRef(ref);
  const { buttonProps, isPressed, isSelected } = useToggleButtonGroupItem(
    { ...press, id: value, isDisabled: blocked, elementType: 'button' },
    state,
    domRef,
  );
  const { interactionProps, dataAttributes } = useM3Interaction(
    { isDisabled: blocked, isPressed, isSelected, isDragged },
    domRef,
  );
  return (
    <button
      {...mergeProps(dom, buttonProps, interactionProps)}
      {...dataAttributes}
      {...ownTabIndex(dom, disabled)}
      {...heldAttributes(split, dom)}
      {...element}
      type={type}
      value={value}
      ref={domRef}
    >
      {renderChildren(children, isSelected)}
    </button>
  );
}

/**
 * An enclosing overlay trigger adds its press handler (chained), ARIA attributes and ref. A held
 * button keeps focus, so a menu trigger's own keys (Enter, Space and the arrows) are left out.
 */
function useTriggeredProps({ ref: ownRef, ...props }: ButtonBaseProps & HeldProps) {
  const { ref: triggerRef, ...trigger } = useContext(TriggerContext) ?? {};
  if (props.softDisabled || (props.pending && !props.toggle)) delete trigger.onKeyDown;
  const ref = useMergedRef(ownRef as Ref<HTMLElement> | undefined, triggerRef);
  return { ...(mergeProps(trigger, props) as ButtonBaseProps), ref } as ButtonBaseProps;
}

/**
 * Unstyled button behaviour shared by every button-like component: a `<button>`, a
 * link (`href`, or the app's own in `render`) or a toggle (`toggle`), with React Aria press, focus and keyboard
 * handling, and the M3 interaction `data-*` attributes and ripple origin from
 * `useM3Interaction`. DOM props pass through; `className` and `style` go on the element.
 * `pending` and `softDisabled` block presses but keep focus (see {@link ButtonBasePendingProps} and
 * {@link ButtonBaseSoftDisabledProps}).
 */
export function ButtonBase(ownProps: ButtonBaseProps & HeldProps) {
  const groupState = useContext(ToggleGroupStateContext);
  const merged = useTriggeredProps(ownProps);
  if (isLinkProps(merged)) {
    return <LinkBase {...(merged as ButtonBaseLinkProps | ButtonBaseRenderProps)} />;
  }
  // A `render` that came to nothing (`cond && <Link />`) leaves a button.
  const { render: _render, ...props } = merged as ButtonBaseActionProps | ButtonBaseToggleProps;
  if (props.toggle) {
    if (groupState && props.value !== undefined) {
      const { selected, defaultSelected, onSelectedChange, toggle, value, ...item } = props;
      if (
        process.env.NODE_ENV !== 'production' &&
        (selected !== undefined || defaultSelected !== undefined || onSelectedChange)
      ) {
        console.warn(
          `[@windmorph/react] Toggle "${value}" is inside a selection group; use the group's selectedKeys instead of selected / onSelectedChange.`,
        );
      }
      return <GroupItemBase {...item} value={value} state={groupState} />;
    }
    return <ToggleBase {...props} />;
  }
  return <ActionBase {...props} />;
}
