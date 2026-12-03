'use client';

import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ComponentPropsWithRef,
  type CSSProperties,
  type ElementType,
  type MouseEvent as ReactMouseEvent,
  type MouseEventHandler,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import { mergeProps } from 'react-aria';
import { cn } from '../utils/cn';
import { LinkContext, type LinkHandle } from '../utils/link-context';
import { hasLinkRender } from '../utils/link-props';
import { warnOnce } from '../utils/warn-once';

/**
 * Draws a pressed link again where its menu stood, once the menu has closed and the link has left
 * the page; @internal
 */
export const LinkReplayContext = createContext<
  ((link: ResolvedLink, onMiss: () => void) => void) | null
>(null);

export interface LinkProviderProps {
  children?: ReactNode;
  /**
   * The component that draws every library link given by `href` (on a `Button`, `ListItem`,
   * `MenuItem`, …), so the app's router opens it with everything its own link does. It gets
   * `href`, `children`, a `ref` and an `<a>`'s props, and passes them on; a router whose link takes
   * another prop needs a small adapter. `null` goes back to a plain `<a>`.
   */
  component: ElementType | null;
}

/**
 * Has the app's own router link draw the library's links. In a Next.js app use
 * `NextRouterProvider` (`@windmorph/react/next`) instead, which does this with `next/link`. A link
 * given with `render` needs neither.
 *
 * @example
 * const AppLink = ({ href, ...props }) => <RouterLink to={href} {...props} />;
 * <LinkProvider component={AppLink}>…</LinkProvider>
 */
export function LinkProvider({ component, children }: LinkProviderProps) {
  const outer = useContext(LinkContext);
  const value = useMemo(() => ({ ...outer, component }), [outer, component]);
  return <LinkContext value={value}>{children}</LinkContext>;
}

type LinkElementOwnProps = Readonly<Record<string, unknown>>;

const NO_PROPS: LinkElementOwnProps = {};

/** The one element `render` holds. A Server Component's can arrive as a lazy one, resolved here. */
function resolveRender(render: ReactNode): ReactElement<LinkElementOwnProps> | undefined {
  if (!hasLinkRender(render)) return undefined;
  const [element, ...others] = Children.toArray(render);
  if (!isValidElement<LinkElementOwnProps>(element) || others.length > 0 || isFragment(element)) {
    throw new Error(
      '[@windmorph/react] `render` takes one link element, such as `render={<Link href="/trips" />}`.',
    );
  }
  return element;
}

function isFragment(element: ReactElement): boolean {
  return (element.type as unknown) === Symbol.for('react.fragment');
}

export interface LinkElementOptions {
  /** The app's own link element, which is drawn with the component's look. */
  render?: ReactNode;
  /** The address of a link without `render`. */
  href?: string | undefined;
  /** A disabled link keeps the role and goes nowhere. @default false */
  disabled?: boolean;
  /** The link's `download`: with `href` it is the browser's to save, so no router draws it. */
  download?: unknown;
}

/** A component's link, as {@link LinkElement} draws it. */
export interface ResolvedLink {
  /** The app's element from `render`. */
  element: ReactElement<LinkElementOwnProps> | undefined;
  /** The component that draws `href`, if the app's router has one. */
  component: ElementType | null;
  href: string | undefined;
  disabled: boolean;
  /**
   * Whether the app's link navigates. React Aria must then be given no `href`, or both would
   * answer a press.
   */
  routed: boolean;
  /** The app's own props on `element`, such as the `target` a default `rel` depends on. */
  own: LinkElementOwnProps;
}

/** Works out who draws a component's link and who navigates. */
export function useLinkElement({
  render,
  href,
  disabled = false,
  download,
}: LinkElementOptions): ResolvedLink {
  const { component } = useContext(LinkContext);
  // A router's link would ask for the file as soon as the link is on the screen (prefetching).
  const saves = download != null && download !== false;
  const element = resolveRender(render);
  if (element && href != null) {
    throw new Error(
      '[@windmorph/react] Give a link as `render` or `href`, not both: the element in `render` has the address.',
    );
  }
  if (process.env.NODE_ENV !== 'production' && element?.props.children != null) {
    warnOnce(
      'link-element-children',
      '[@windmorph/react] The element in `render` has content of its own, which isn\'t drawn. Put it in the component: `<Button render={<Link href="/trips" />}>Trips</Button>`.',
    );
  }
  return {
    element,
    component,
    href,
    disabled,
    routed: !disabled && (element !== undefined || (component !== null && href != null && !saves)),
    own: element?.props ?? NO_PROPS,
  };
}

type LinkStateFunction<Value> = (state: unknown) => Value;

// Some routers' links take a function of whether the link is active, so it stays one.
function mergeClassName(className: string | undefined, own: unknown) {
  if (typeof own !== 'function') return cn(className, own as string | undefined);
  return (state: unknown) => cn(className, (own as LinkStateFunction<string | undefined>)(state));
}

function mergeStyle(style: CSSProperties | undefined, own: unknown) {
  if (typeof own !== 'function') return { ...style, ...(own as CSSProperties | undefined) };
  return (state: unknown) => ({
    ...style,
    ...(own as LinkStateFunction<CSSProperties | undefined>)(state),
  });
}

const DISABLED_KEEPS = /^(aria-|data-|id$|role$|title$|lang$|dir$)/;

/** What a disabled link keeps of the app's element: its name and hooks, none of its router's props. */
function disabledProps(own: LinkElementOwnProps): LinkElementOwnProps {
  return Object.fromEntries(Object.entries(own).filter(([key]) => DISABLED_KEEPS.test(key)));
}

/** Gives a ref its element, and returns what takes it back. */
function setRef<Element>(ref: Ref<Element> | undefined, node: Element | null): () => void {
  if (typeof ref === 'function') {
    const cleanup = ref(node);
    return typeof cleanup === 'function' ? cleanup : () => ref(null);
  }
  if (ref) ref.current = node;
  return () => {
    if (ref) ref.current = null;
  };
}

function warnUnlessLink(node: HTMLElement) {
  if (node.tagName.toLowerCase() === 'a' && node.hasAttribute('href')) return;
  warnOnce(
    'link-element',
    "[@windmorph/react] The element in `render` must draw an <a> with an address, or the keyboard can't reach it. Give the router's link, such as next/link.",
  );
}

type Replay = (link: ResolvedLink, onMiss: () => void) => void;

/**
 * A link's element on the page and the press that gets past what stopped the first one. One object
 * for the link's life, so handlers read it as it is now.
 */
function createLinkPress() {
  let anchor: HTMLAnchorElement | null = null;
  let followable = true;
  let pass: 'none' | 'open' | 'used' = 'none';
  return {
    attach: (element: HTMLAnchorElement | null, routed: boolean) => {
      anchor = element;
      followable = routed;
    },
    /** A wrapper that doesn't pass the ref on still shows its element when it is pressed. */
    pressed: (element: HTMLAnchorElement) => {
      if (!anchor?.isConnected) anchor = element;
    },
    /** Whether `again` is pressing the link now. */
    isAgain: () => pass !== 'none',
    takePass: () => {
      if (pass !== 'open') return false;
      pass = 'used';
      return true;
    },
    address: () => anchor?.href ?? '',
    /** Presses it again for `address`, the one it had when it was first pressed. */
    again: (link: ResolvedLink, address: string, replay: Replay | null, onMiss: () => void) => {
      // Disabled since it was pressed: a click would only run the app's handlers again.
      if (!followable) {
        onMiss();
        return;
      }
      // Gone, or it leads somewhere else by now: a copy of the link that was pressed opens it.
      if (!anchor?.isConnected || anchor.href !== address) {
        if (replay) replay(link, onMiss);
        else onMiss();
        return;
      }
      pass = 'open';
      try {
        // An event of its own: `click()` does nothing inside a click a script started. Not
        // prevented, the browser follows the link.
        const followed = anchor.dispatchEvent(
          new MouseEvent('click', { bubbles: true, cancelable: true, composed: true }),
        );
        if (followed || !isOpen()) return;
      } finally {
        pass = 'none';
      }
      onMiss();
    },
  };
  function isOpen() {
    return pass === 'open';
  }
}

export interface LinkElementProps extends ComponentPropsWithRef<'a'> {
  /** From {@link useLinkElement}. */
  link: ResolvedLink;
}

/**
 * Draws a component's link: the app's element from `render`, the router's link for `href`, or an
 * `<a>` with the address as given. Where `link.routed` is false, spread the props of React Aria's
 * `useLink({ href })` on it, as the library's components do, for an address with the app's base path
 * that its `RouterProvider` opens. The element's handlers run as well as the component's, its classes and styles come last,
 * and every other prop of it is left alone. For building a component with a link of its own.
 */
export function LinkElement({
  link,
  children,
  className,
  style,
  ref,
  href,
  onClick,
  ...props
}: LinkElementProps) {
  const { routerProps } = useContext(LinkContext);
  const replay = useContext(LinkReplayContext);
  const [press] = useState(createLinkPress);
  const { element, own, routed } = link;
  const {
    className: ownClassName,
    style: ownStyle,
    children: _children,
    ref: ownRef,
    onClick: ownOnClick,
    ...ownRest
  } = own;
  const rendersApp = routed && element !== undefined;
  // The same ref for as long as both stay the same: a new one each time would have the router's
  // link start watching the element again on every render.
  const attach = useCallback(
    (node: HTMLAnchorElement | null) => {
      press.attach(node, routed);
      const detach = setRef(ref, node);
      const detachOwn = setRef(ownRef as Ref<HTMLAnchorElement> | undefined, node);
      if (process.env.NODE_ENV !== 'production' && node && rendersApp) {
        warnUnlessLink(node);
      }
      return () => {
        press.attach(null, true);
        detach();
        detachOwn();
      };
    },
    [press, ref, ownRef, routed, rendersApp],
  );

  if (!routed) {
    return (
      <a
        {...(element ? mergeProps(disabledProps(own), props) : props)}
        // The router's address where the component worked one out (React Aria's `useHref`).
        href={href ?? (link.disabled ? undefined : link.href)}
        onClick={onClick}
        className={element ? cn(className, stringOrNothing(ownClassName)) : className}
        style={element ? { ...style, ...objectOrNothing(ownStyle) } : style}
        ref={attach}
      >
        {children}
      </a>
    );
  }

  const handle: LinkHandle = {
    own,
    takePass: press.takePass,
    address: press.address,
    press: (address, onMiss) => press.again(link, address, replay, onMiss),
  };

  const merged = mergeProps(ownRest, props) as Record<string, unknown>;
  const onClickCapture = merged.onClickCapture as MouseEventHandler<HTMLAnchorElement> | undefined;

  const drawn = {
    ...merged,
    ...(onClickCapture && {
      onClickCapture: (event: ReactMouseEvent<HTMLAnchorElement>) => {
        if (!press.isAgain()) onClickCapture(event);
      },
    }),
    // React Aria always gives a place in the Tab order (0), where the app's own link may have
    // another. In a menu the arrow keys move between the items, so the menu's stands.
    ...(ownRest.tabIndex !== undefined &&
      !props.role?.startsWith('menuitem') && { tabIndex: ownRest.tabIndex }),
    onClick: (event: ReactMouseEvent<HTMLAnchorElement>) => {
      press.pressed(event.currentTarget);
      // Pressed again by `press`: the app's handlers have run, and nothing around it hears of it.
      if (press.isAgain()) {
        event.stopPropagation();
        return;
      }
      onClick?.(event);
      // A press the component took (a pending link, the end of a drag) isn't a press on the link.
      if (event.defaultPrevented) return;
      (ownOnClick as MouseEventHandler<HTMLAnchorElement> | undefined)?.(event);
    },
    // A plain element has no use for a router's props.
    ...(typeof (element?.type ?? link.component) !== 'string' && routerProps?.(handle)),
    ref: attach,
  };
  if (element) {
    return cloneElement(element as ReactElement<Record<string, unknown>>, {
      ...drawn,
      className: mergeClassName(className, ownClassName),
      style: mergeStyle(style, ownStyle),
      children,
    });
  }
  const AppLink = link.component as ElementType;
  return (
    <AppLink {...drawn} href={link.href} className={className} style={style}>
      {children}
    </AppLink>
  );
}

const stringOrNothing = (value: unknown) => (typeof value === 'string' ? value : undefined);
const objectOrNothing = (value: unknown) =>
  typeof value === 'object' ? (value as CSSProperties) : undefined;
