'use client';

import { animate, useReducedMotion } from 'motion/react';
import {
  isValidElement,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react';
import { useM3Spring } from '../../motion/use-m3-spring';
import { setRippleOrigin, useRippleHold } from '../../primitives/use-m3-interaction';
import {
  ButtonBase,
  type ButtonBaseActionProps,
  type ButtonBaseLinkProps,
  type ButtonBaseRenderProps,
} from '../../primitives/ButtonBase';
import { cn } from '../../utils/cn';
import { BadgedBox, DEFAULT_BADGE_LABELS, type BadgeProps } from '../badge/Badge';
import { useLabels } from '../labels/use-labels';
import { navItemStyles, type NavItemLayout } from './nav-item-styles';
import { mergeDataTokens } from '../../utils/merge-data-tokens';

export interface NavItemClassNames {
  /** The item's button or link, merged with `className`. */
  root?: string;
  /** The pill around the icon that holds the active indicator and the state layer. */
  pill?: string;
  /** The active indicator: the filled pill shown on the current destination. */
  indicator?: string;
  /** The state layer over the pill (hover, focus and press). */
  stateLayer?: string;
  /** The icon. */
  icon?: string;
  /** The label text. */
  label?: string;
  /** The badge's wrapper: on the icon, or after the label in the expanded rail. */
  badge?: string;
}

export interface NavItemOwnProps {
  /** The icon. Hidden from assistive tech; the label names the item. */
  icon: ReactElement;
  /** Icon shown while the item is the current destination, e.g. a filled variant. */
  currentIcon?: ReactElement;
  /** @deprecated Use `currentIcon`, its name since 0.2.9; this one goes in a later minor release. */
  selectedIcon?: ReactElement;
  /** The label. */
  children: ReactNode;
  /**
   * Marks the current destination (`aria-current="page"`): the page the app is on, which the
   * item shows with its active indicator. @default false
   */
  current?: boolean;
  /**
   * @deprecated Use `current`, its name since 0.2.9 (the item marks the current page with
   * `aria-current`, which isn't a selection); this one goes in a later minor release.
   */
  selected?: boolean;
  /**
   * A `Badge` for dynamic information, such as a count. It overlaps the icon's top end, or
   * sits after the label in the expanded rail. It describes the item to assistive tech
   * with its text, or with `badgeLabel`.
   */
  badge?: ReactElement<BadgeProps>;
  /**
   * What the badge means, read after the item's name, e.g. "3 new messages". Defaults to
   * the badge's `label` or text; a small (dot) badge reads its `labels.newNotification`
   * ("New notification"), as M3 asks of badges without a count.
   */
  badgeLabel?: string;
  /**
   * Called when the current destination is pressed again. M3: re-selecting the active
   * destination resets the page's scroll position to the top, so scroll to the top here.
   */
  onReselect?: () => void;
  /** Classes for each part, by slot. */
  classNames?: NavItemClassNames;
}

type OmitItem<T> = Omit<T, keyof NavItemOwnProps | 'toggle'>;

export type NavItemProps = NavItemOwnProps &
  (
    | OmitItem<ButtonBaseActionProps>
    | OmitItem<ButtonBaseLinkProps>
    | OmitItem<ButtonBaseRenderProps>
  );

/**
 * Slides the current item's pill from the previous current item's, on the fast spatial
 * spring, changing width on the way when their labels differ. `lastIndicatorRef` holds the
 * last current pill for every item in one list; without it the pill doesn't slide, and under
 * reduced motion it fades in place.
 */
function useSlidingIndicator(
  current: boolean,
  lastIndicatorRef: RefObject<HTMLElement | null> | undefined,
) {
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const wasCurrent = useRef(current);
  const spring = useM3Spring('spatial', 'fast');
  const reducedMotion = useReducedMotion();
  useLayoutEffect(() => {
    const indicator = indicatorRef.current;
    const changed = wasCurrent.current !== current;
    wasCurrent.current = current;
    if (!lastIndicatorRef || !current || !indicator) return;
    const previous = lastIndicatorRef.current;
    lastIndicatorRef.current = indicator;
    if (!changed || reducedMotion || !previous?.isConnected || previous === indicator) return;
    // Measure both pills at rest; an earlier slide may have left a transform or width behind.
    indicator.style.transform = '';
    indicator.style.width = '';
    const from = previous.getBoundingClientRect();
    const to = indicator.getBoundingClientRect();
    const offset = from.top - to.top;
    if (offset === 0) return;
    // Start from the old place and width now: Motion's first frame comes a frame later.
    indicator.style.transform = `translateY(${offset}px)`;
    if (from.width === to.width) {
      animate(indicator, { y: [offset, 0] }, spring);
      return;
    }
    indicator.style.width = `${from.width}px`;
    // Width animates in px; once settled the pill sizes itself to its content again.
    void animate(indicator, { y: [offset, 0], width: [from.width, to.width] }, spring).then(() => {
      indicator.style.width = '';
    });
  }, [current, lastIndicatorRef, reducedMotion, spring]);
  return indicatorRef;
}

/**
 * What a badge tells assistive tech about its item: its `label`, its text, or, for a small
 * badge (no children), `newNotification`: the badge's own word, a `LabelsProvider`'s, or
 * "New notification".
 */
function badgeDescription(
  badge: ReactElement<BadgeProps> | undefined,
  newNotification: string,
): string | null {
  // A badge can arrive as a lazy server reference without props yet (React's dev server
  // rendering), so read it only from a real element.
  if (!isValidElement<BadgeProps>(badge)) return null;
  const { label, children } = badge.props;
  if (label != null) return label;
  if (typeof children === 'string' || typeof children === 'number') return String(children);
  if (children == null || children === false) return newNotification;
  return null;
}

/** Shared navigation item: a link (`href` or `render`) or button with the M3 pill indicator. */
export function NavItem({
  layout,
  enterLabel,
  lastIndicatorRef,
  icon,
  currentIcon: currentIconProp,
  selectedIcon,
  children,
  current: currentProp,
  selected,
  badge,
  badgeLabel,
  onReselect,
  classNames,
  className,
  ...base
}: NavItemProps & {
  layout: NavItemLayout;
  enterLabel?: boolean;
  /** The list's last current pill, so this item's pill slides from it when it becomes current. */
  lastIndicatorRef?: RefObject<HTMLElement | null>;
}) {
  const current = currentProp ?? selected ?? false;
  const currentIcon = currentIconProp ?? selectedIcon;
  const styles = navItemStyles({ layout, enterLabel, slide: Boolean(lastIndicatorRef) });
  const indicatorRef = useSlidingIndicator(current, lastIndicatorRef);
  const descriptionId = useId();
  const inline = layout === 'rail-start' || layout === 'bar-start';
  // M3: badges sit on the icon, except in the expanded rail, where they follow the label.
  const badgeAfterLabel = layout === 'rail-start';
  // The badge's words as the badge itself reads them, a `LabelsProvider`'s included.
  const { newNotification } = useLabels(
    'Badge',
    DEFAULT_BADGE_LABELS,
    isValidElement<BadgeProps>(badge) ? badge.props.labels : undefined,
  );
  const description = badgeLabel ?? badgeDescription(badge, newNotification);
  const label = (
    <span
      data-nav-label=""
      data-slot="label"
      className={styles.label({ class: classNames?.label })}
    >
      {children}
    </span>
  );
  const iconFaces = currentIcon ? (
    <>
      <span data-shown={!current || undefined} className={styles.iconFace()}>
        {icon}
      </span>
      <span data-shown={current || undefined} className={styles.iconFace()}>
        {currentIcon}
      </span>
    </>
  ) : (
    icon
  );
  const action = base as ButtonBaseActionProps;
  // M3: a press ripples through the pill. The item is the pressable element, so the pill's
  // state layer gets its own press state and a ripple origin in its own box.
  const stateLayerRef = useRef<HTMLSpanElement>(null);
  const [pressed, setPressed] = useState(false);
  const rippling = useRippleHold(pressed && !action.disabled);
  return (
    <ButtonBase
      {...action}
      onPress={(event) => {
        action.onPress?.(event);
        if (current) onReselect?.();
      }}
      onPressChange={(isPressed) => {
        action.onPressChange?.(isPressed);
        setPressed(isPressed);
      }}
      onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
        action.onPointerDown?.(event);
        if (stateLayerRef.current && !action.disabled && event.button === 0) {
          setRippleOrigin(stateLayerRef.current, event.clientX, event.clientY);
        }
      }}
      onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => {
        action.onKeyDown?.(event);
        if (
          stateLayerRef.current &&
          !action.disabled &&
          (event.key === 'Enter' || event.key === ' ')
        ) {
          setRippleOrigin(stateLayerRef.current);
        }
      }}
      data-nav-item=""
      // An explicit value wins, for a destination that shows as current without being the page.
      aria-current={action['aria-current'] ?? (current ? 'page' : undefined)}
      aria-describedby={
        [action['aria-describedby'], badge && description != null ? descriptionId : undefined]
          .filter(Boolean)
          .join(' ') || undefined
      }
      data-current={current || undefined}
      // The bar's or rail's component tokens, resolved on the item for its state and layout.
      data-tokens={mergeDataTokens(
        layout.startsWith('rail') ? 'md-comp-nav-rail' : 'md-comp-nav-bar',
        action,
      )}
      data-layout={layout}
      className={styles.root({ class: cn(classNames?.root, className) })}
    >
      <span data-slot="pill" className={styles.pill({ class: classNames?.pill })}>
        <span
          ref={indicatorRef}
          aria-hidden="true"
          data-slot="indicator"
          className={styles.indicator({ class: classNames?.indicator })}
        />
        <span
          ref={stateLayerRef}
          aria-hidden="true"
          data-rippling={rippling || undefined}
          data-disabled={action.disabled || undefined}
          className={styles.stateLayer({ class: classNames?.stateLayer })}
        />
        <span className={styles.content()}>
          <span
            aria-hidden="true"
            data-slot="icon"
            className={styles.icon({ class: classNames?.icon })}
          >
            {badge && !badgeAfterLabel ? (
              <BadgedBox badge={badge} className={styles.badgedBox({ class: classNames?.badge })}>
                <span className={styles.iconStack()}>{iconFaces}</span>
              </BadgedBox>
            ) : (
              iconFaces
            )}
          </span>
          {inline && label}
          {badge && badgeAfterLabel && (
            <span aria-hidden="true" className={styles.badge({ class: classNames?.badge })}>
              {badge}
            </span>
          )}
        </span>
      </span>
      {!inline && label}
      {badge && description != null && (
        <span id={descriptionId} hidden>
          {description}
        </span>
      )}
    </ButtonBase>
  );
}
