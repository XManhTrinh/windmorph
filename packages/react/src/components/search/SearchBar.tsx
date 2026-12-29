'use client';

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ComponentProps,
  type CompositionEvent,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';
import { useReducedMotion } from 'motion/react';
import { mergeProps, mergeRefs, useDialog, useModalOverlay, useObjectRef } from 'react-aria';
import { useOverlayTriggerState, type OverlayTriggerState } from 'react-stately';
import { useControlledState } from 'react-stately/useControlledState';
import { Overlay } from '../../primitives/Overlay';
import { useDomDirection } from '../../primitives/use-dom-direction';
import { usePresence } from '../../primitives/use-presence';
import { useRootRef } from '../../primitives/use-root-ref';
import { hasModifier } from '../../utils/has-modifier';
import { firstTabbable } from '../../utils/focus';
import { isInputMethodKey, withoutInputMethodKeys } from '../../utils/input-method';
import { useCloseOnBack } from '../../utils/close-on-back';
import { densityAttribute, type Density } from '../../tokens/density';
import { cn } from '../../utils/cn';
import {
  pickDescriptionAria,
  splitRootProps,
  type WrapperRootDOMProps,
} from '../../utils/root-props';
import { useSteadyRef } from '../../utils/use-steady-ref';
import { useOpenSurface } from '../../utils/open-surface-store';
import { useNestedOverlayState } from '../../utils/overlay-nest';
import { COMPACT_WINDOW, useMediaQuery } from '../date-picker/use-media-query';
import { ButtonContext, standardIconButtons } from '../button/ButtonContext';
import { SearchFieldFrame } from './search-field-frame';
import { searchBarStyles } from './search-styles';

/** Set by `SearchAppBar` for the search bar inside it. */
export const SearchAppBarContext = createContext<{ scrolled: boolean } | null>(null);

/** What a search bar's icons can depend on. */
export interface SearchBarIconState {
  expanded: boolean;
  /** Collapses the search view, e.g. from a back button. */
  collapse: () => void;
  /**
   * The view in effect (`auto` resolved for the window), so a back button can show in the
   * full-screen view only.
   */
  view: 'docked' | 'full-screen';
}

type SearchBarIcon = ReactNode | ((state: SearchBarIconState) => ReactNode);

export interface SearchBarClassNames {
  /** The outer container, merged with `className`. */
  root?: string;
  /** The pill around the icons and the input (collapsed and expanded). */
  field?: string;
  /** The text input (collapsed and expanded). */
  input?: string;
  /** The leading icon slot. */
  leading?: string;
  /** The trailing icon slot. */
  trailing?: string;
  /** The scrim behind the docked view. */
  scrim?: string;
  /** The expanded view: the docked panel or the full-screen surface. */
  view?: string;
  /** The expanded content: the docked dropdown or the full-screen content area. */
  content?: string;
}

type Naming =
  | {
      /** Accessible name for the search bar and its input. Required unless `aria-labelledby` is set. */
      'aria-label': string;
    }
  | {
      /** The id of the element that names the search bar and its input. Required unless `aria-label` is set. */
      'aria-labelledby': string;
    };

/**
 * Attributes for the search inputs, e.g. `aria-keyshortcuts`, `aria-describedby`,
 * `enterKeyHint`, `autoComplete`, `spellCheck`, `inputMode` or event handlers. The bar owns
 * its value, name, role and popup state, so those keys are left out; an `id` or `name`
 * would be duplicated, since the bar renders a second input while expanded.
 */
export type SearchBarInputProps = Omit<
  ComponentProps<'input'>,
  | 'ref'
  | 'id'
  | 'name'
  | 'type'
  | 'role'
  | 'value'
  | 'defaultValue'
  | 'onChange'
  | 'placeholder'
  | 'className'
  | 'children'
  | 'dangerouslySetInnerHTML'
  | 'inert'
  | 'aria-label'
  | 'aria-labelledby'
  | 'aria-expanded'
  | 'aria-haspopup'
  | 'aria-controls'
  | 'aria-hidden'
> & {
  [data: `data-${string}`]: string | number | boolean | undefined;
};

interface SearchBarOwnProps extends WrapperRootDOMProps {
  /** The root element's id. */
  id?: string;
  /**
   * The ids of elements that describe the search, for both inputs (the bar's and the open
   * view's), before any `inputProps['aria-describedby']`.
   */
  'aria-describedby'?: string;
  /** The id of an element with more details about the search, for both inputs. */
  'aria-details'?: string;
  /** Controlled query. */
  value?: string;
  /** Initial query when uncontrolled. @default "" */
  defaultValue?: string;
  /** Called with the query as it changes. */
  onChange?: (value: string) => void;
  /**
   * Called with the query when the user presses Enter (the keyboard's search action) in the
   * open search view. Enter in the collapsed bar opens the view.
   */
  onSubmit?: (value: string) => void;
  /** Controlled expansion of the search view. */
  expanded?: boolean;
  /** Whether the search view starts expanded (uncontrolled). @default false */
  defaultExpanded?: boolean;
  /** Called when the search view expands or collapses. */
  onExpandedChange?: (expanded: boolean) => void;
  /**
   * Back closes the full-screen view (the browser's Back button, Android's back gesture, the
   * iPhone's edge swipe), through the same path as Escape; `false` leaves Back to the page. The
   * docked view leaves Back to the page. A view kept open after a Back takes the next Back once
   * its history entry comes back, at the next press, or key other than Escape; a Back before
   * that leaves the page.
   * @default true
   */
  closeOnBack?: boolean;
  /**
   * How the bar expands: `docked`, a dropdown below it over a scrim; `full-screen`, a view
   * that fills the window; `auto`, full screen on compact windows (below 600px wide) and
   * docked on larger ones, as M3 recommends ("Full-screen layout: Default for compact
   * breakpoints"; docked is "Best for medium and expanded windows"). It follows the window
   * as it resizes.
   * @default "auto"
   */
  view?: SearchBarView;
  /** Hint text shown in the empty input, e.g. "Search mail". */
  placeholder?: string;
  /** Leading icon, e.g. a search icon, or a back button while expanded. */
  leadingIcon?: SearchBarIcon;
  /**
   * Trailing content: one or two icon buttons (e.g. voice search and a clear button), or an
   * avatar (an `img`, drawn at 30px) with up to one icon button (M3).
   */
  trailingIcon?: SearchBarIcon;
  /**
   * Centre the placeholder and the query while the bar is collapsed (M3's search app bar
   * supports centred text). @default "start"
   */
  textAlign?: 'start' | 'center';
  /**
   * Web density of the collapsed bar, `0` to `-3`: each step takes 4px off it (56px at 0, 44px at
   * -3), and its icon buttons keep their size and 48px touch targets. The open view's field stays
   * 56px. Left out, the bar takes the density of the nearest `ThemeProvider` or `ThemeScope`,
   * but in a `SearchAppBar` it stays 56px, as M3's app bars keep their height. M3 asks for
   * density to be the reader's choice rather than a default, so prefer setting it there.
   * @default 0
   */
  density?: Density;
  /**
   * What screen readers hear when the suggestions or results change while the view is open
   * (M3: "the screen reader must announce the change"), e.g. "5 results". Announced
   * politely whenever it changes.
   */
  resultsAnnouncement?: string;
  /**
   * The expanded content: suggestions or results, usually a list. ↓ from the input moves
   * focus into it.
   */
  children?: ReactNode;
  /** The input element (collapsed, or expanded while the view is open). */
  inputRef?: Ref<HTMLInputElement>;
  /**
   * Attributes for both inputs, the collapsed one and the expanded view's. They replace the
   * bar's defaults (`enterKeyHint="search"`, `autoComplete="off"`, `spellCheck={false}`);
   * event handlers run before the bar's own, and the bar's role, name, value and popup state
   * always win.
   */
  inputProps?: SearchBarInputProps;
  /** Ref to the root `<div>` element. */
  ref?: Ref<HTMLDivElement>;
  /** Classes for the root element, merged with `classNames.root`; consumer classes win. */
  className?: string;
  /** Inline styles for the root element. */
  style?: CSSProperties;
  /** Classes for each part, by slot. */
  classNames?: SearchBarClassNames;
  /** `data-*` attributes, like the other DOM attributes, go to the root. */
  [data: `data-${string}`]: string | number | boolean | undefined;
}

export type SearchBarProps = SearchBarOwnProps & Naming;

/** How a {@link SearchBar} expands. */
export type SearchBarView = 'auto' | 'docked' | 'full-screen';

interface BarRect {
  top: number;
  left: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
  /** The icon slots' margin at the bar's ends, which the view's field starts from. */
  inset: string;
  rtl: boolean;
}

/** How far the docked field widens on each side when focused (24dp → 12dp margins). */
const FOCUSED_GROWTH = 12;
/** The search bar's maximum width (M3). */
const MAX_WIDTH = 720;
/** The focused search bar's height (M3: "Search bar container Height 56dp"). */
const FIELD_HEIGHT = 56;
/** The icon slots' margin at the ends of a 56px field; a dense bar sets its own. */
const SLOT_INSET = '4px';

/**
 * M3 Expressive search bar: a 56px pill that expands into a search view, either a dropdown
 * below the bar (docked) or a full-screen view, holding suggestions or results. Pressing
 * the bar, typing into it or ↓ expands it; Escape, a press outside or `collapse()` closes it.
 *
 * @example
 * <SearchBar aria-label="Search mail" placeholder="Search mail" leadingIcon={<SearchIcon />}
 *   value={query} onChange={setQuery} onSubmit={search}>
 *   <SuggestionList … />
 * </SearchBar>
 */
export function SearchBar(props: SearchBarProps) {
  const {
    value,
    defaultValue,
    onChange,
    onSubmit,
    expanded,
    defaultExpanded,
    onExpandedChange,
    closeOnBack = true,
    view: requestedView = 'auto',
    placeholder,
    leadingIcon,
    trailingIcon,
    textAlign = 'start',
    density,
    resultsAnnouncement,
    children,
    inputRef,
    inputProps: consumerInputProps,
    ref,
    className,
    style,
    classNames,
    ...rest
  } = props;
  const { 'aria-label': label, 'aria-labelledby': labelledBy } = props as {
    'aria-label'?: string;
    'aria-labelledby'?: string;
  };
  // The server and the first client render see a docked view, so hydration matches.
  const compact = useMediaQuery(COMPACT_WINDOW);
  const view = requestedView === 'auto' ? (compact ? 'full-screen' : 'docked') : requestedView;
  const [query, setQuery] = useControlledState(value, defaultValue ?? '', onChange);
  const state = useOverlayTriggerState({
    isOpen: expanded,
    defaultOpen: defaultExpanded,
    onOpenChange: onExpandedChange,
  });
  const appBar = useContext(SearchAppBarContext);
  const [direction, directionRef] = useDomDirection();
  const rootRef = useRootRef(ref, directionRef);
  const [rect, setRect] = useState<BarRect | null>(null);
  // The views grow from the bar as `--m3-search-progress` runs; under reduced motion they
  // only fade (the scrim, or the full-screen view).
  const reduceMotion = useReducedMotion();
  const { isPresent, isExiting, exitProps } = usePresence(
    state.isOpen,
    reduceMotion ? 'opacity' : '--m3-search-progress',
  );
  // Back closes the full-screen view, which covers the page (docs/plans/close-on-back.md).
  useCloseOnBack({
    open: view === 'full-screen' && state.isOpen && !isExiting,
    onClose: state.close,
    enabled: closeOnBack,
  });

  // As the view starts leaving, focus goes back at once to what had it when the view opened
  // (WAI-ARIA: a closing dialog returns focus to what opened it), not when the view unmounts
  // ~450ms later: typing meanwhile reaches the bar, which opens the view again (2026-10-17).
  // That's the bar's input when the bar opened it, and whatever had focus when an app's
  // shortcut did (a link stays focused after ⌘K and Escape); the bar's input otherwise.
  const collapsedRef = useRef<HTMLInputElement>(null);
  const collapsedInputRef = useMemo(
    () => mergeRefs(collapsedRef, isPresent ? undefined : inputRef),
    [isPresent, inputRef],
  );
  // Read before the view's input takes focus (a passive effect) and before React Aria's
  // focus scope would restore it on unmount, which this hand-over replaces.
  const restoreRef = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const doc = collapsedRef.current?.ownerDocument;
    if (!state.isOpen || !doc) return;
    const active = doc.activeElement;
    restoreRef.current = active instanceof HTMLElement && active !== doc.body ? active : null;
  }, [state.isOpen]);
  useEffect(() => {
    const collapsed = collapsedRef.current;
    if (!isExiting || !collapsed) return;
    // Only from inside the leaving view: a press outside that moved focus elsewhere keeps it.
    if (!collapsed.ownerDocument.activeElement?.closest('[data-exiting]')) return;
    const previous = restoreRef.current;
    const target =
      previous?.isConnected && !previous.closest('[data-exiting]') ? previous : collapsed;
    target.focus({ preventScroll: true });
  }, [isExiting]);

  // The expanded view starts from the bar's bounds; measure them when it opens, and when the page
  // turns round under it, which moves the bar.
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!state.isOpen || !root) return;
    const box = root.getBoundingClientRect();
    const rootStyle = getComputedStyle(root);
    setRect({
      top: box.top,
      left: box.left,
      right: box.right,
      bottom: box.bottom,
      width: box.width,
      height: box.height,
      inset: rootStyle.getPropertyValue('--m3-search-inset').trim() || SLOT_INSET,
      rtl: rootStyle.direction === 'rtl',
    });
  }, [state.isOpen, direction, rootRef]);

  const iconState: SearchBarIconState = { expanded: state.isOpen, collapse: state.close, view };
  const leading = typeof leadingIcon === 'function' ? leadingIcon(iconState) : leadingIcon;
  const trailing = typeof trailingIcon === 'function' ? trailingIcon(iconState) : trailingIcon;
  // An app bar keeps its height at every density (M3), so the bar in it follows only its own.
  const dense = density !== undefined || appBar == null;
  const styles = searchBarStyles({
    inAppBar: appBar != null,
    dense,
    hasLeading: leading != null,
    hasTrailing: trailing != null,
  });
  const { root: data, rest: own } = splitRootProps(rest, { wrapper: true });
  // The naming attributes describe the inputs, as `aria-label` names them.
  const { 'aria-describedby': describedBy, 'aria-details': details } = own;
  const describedByInput =
    [describedBy, consumerInputProps?.['aria-describedby']].filter(Boolean).join(' ') || undefined;
  // In an app bar the collapsed field is `surface-container`; the expanded view's field
  // keeps the search view's own `surface-container-high`.
  const collapsedTone = appBar ? (appBar.scrolled ? 'scrolled' : 'appBar') : 'default';

  // Icon buttons in a search bar are standard (M3), not the filled default.
  const field = (input: ReactNode, tone: 'default' | 'appBar' | 'scrolled') => (
    <ButtonContext value={standardIconButtons}>
      <SearchFieldFrame
        tone={tone}
        className={classNames?.field}
        leading={
          leading != null && (
            <span data-slot="leading" className={styles.leading({ class: classNames?.leading })}>
              {leading}
            </span>
          )
        }
        trailing={
          trailing != null && (
            <span data-slot="trailing" className={styles.trailing({ class: classNames?.trailing })}>
              {trailing}
            </span>
          )
        }
      >
        {input}
      </SearchFieldFrame>
    </ButtonContext>
  );

  // The consumer's attributes replace the defaults; the bar's own keys always win, and
  // `mergeProps` chains event handlers (the consumer's first).
  const sharedInputProps = (handlers: ComponentProps<'input'>): ComponentProps<'input'> => ({
    ...mergeProps(
      {
        enterKeyHint: 'search',
        autoComplete: 'off',
        spellCheck: false,
        'aria-details': details,
        ...pickDescriptionAria(own),
      },
      consumerInputProps,
      { 'aria-describedby': describedByInput },
      handlers,
    ),
    id: undefined,
    name: undefined,
    role: undefined,
    type: 'search',
    value: query,
    placeholder,
    'aria-label': label,
    'aria-labelledby': label == null ? labelledBy : undefined,
  });
  const inputClass = (align: 'start' | 'center', followsDensity = false) =>
    searchBarStyles({
      dense: followsDensity,
      hasLeading: leading != null,
      hasTrailing: trailing != null,
      textAlign: align,
    }).input({ class: classNames?.input });

  const composition = useOpenOnceComposed(state.open);
  const submitOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && !isInputMethodKey(event)) {
      event.preventDefault();
      // Not the repeat of the Enter that opened the view, which lands here as the view's
      // field takes focus and submitted the query as it stood.
      if (event.repeat) return false;
      onSubmit?.(query);
      return true;
    }
    return false;
  };

  return (
    <div
      {...data}
      id={(own as { id?: string }).id}
      ref={rootRef}
      style={style}
      {...densityAttribute(density)}
      data-expanded={state.isOpen || undefined}
      data-view={view}
      className={styles.root({ class: cn(classNames?.root, className) })}
    >
      {field(
        <input
          {...sharedInputProps({
            onChange: (event: ChangeEvent<HTMLInputElement>) => {
              const next = event.target.value;
              setQuery(next);
              // Compose expands the bar as the user types into it.
              const composing = (event.nativeEvent as InputEvent).isComposing;
              if (next.length > query.length && !composing) state.open();
            },
            ...composition,
            onClick: state.open,
            // Enter and ↓ open the search view, as a click does (Compose expands the bar
            // as its field takes focus); the query is submitted from the open view.
            onKeyDown: (event) => {
              if (isInputMethodKey(event)) return;
              // Alt + ↓ opens a combobox too (WAI-ARIA APG).
              const arrow = event.key === 'ArrowDown' && !event.ctrlKey && !event.metaKey;
              if (event.key === 'Enter' || arrow) {
                event.preventDefault();
                state.open();
              }
            },
          })}
          data-slot="input"
          className={inputClass(textAlign, dense)}
          // The consumer's `inputRef` follows whichever input is live.
          ref={collapsedInputRef}
          // Live again as soon as the view starts leaving: a press or typing on the bar
          // while the view leaves (its parts take no presses) opens it again from where it
          // is, instead of being swallowed for the ~450ms of the exit (2026-10-17).
          inert={state.isOpen}
          aria-hidden={state.isOpen || undefined}
          // A combobox whose popup is the search view's dialog (ARIA 1.2).
          role="combobox"
          aria-expanded={state.isOpen}
          aria-haspopup="dialog"
        />,
        collapsedTone,
      )}
      {isPresent && rect && (
        <Overlay exiting={isExiting} modal={view === 'full-screen'}>
          <SearchView
            view={view}
            state={state}
            rect={rect}
            animateHeight={!reduceMotion}
            isExiting={isExiting}
            exitProps={exitProps}
            label={label}
            labelledBy={labelledBy}
            classNames={classNames}
            styles={styles}
            resultsAnnouncement={resultsAnnouncement}
            field={(contentRef) =>
              field(
                <ExpandedInput
                  {...sharedInputProps({
                    onChange: (event) => setQuery(event.target.value),
                    onKeyDown: (event) => {
                      // M3: once results are queried, the query stays visible but not
                      // focused; focus moves to the results.
                      if (submitOnEnter(event)) {
                        contentRef.current?.focus();
                        return;
                      }
                      // Not the browser's either: with Command it moves the caret on a Mac.
                      if (event.key !== 'ArrowDown' || hasModifier(event)) return;
                      if (!isInputMethodKey(event) && contentRef.current) {
                        const first = firstTabbable(contentRef.current);
                        if (first) {
                          event.preventDefault();
                          first.focus();
                        }
                      }
                    },
                  })}
                  data-slot="input"
                  className={inputClass('start')}
                  inputRef={inputRef}
                  open={state.isOpen}
                />,
                'default',
              )
            }
          >
            {children}
          </SearchView>
        </Overlay>
      )}
    </div>
  );
}

/**
 * Opens the bar once an input method has composed text in it. Opening moves focus to the view's
 * own input, which ended the composition at its first letter.
 */
function useOpenOnceComposed(open: () => void) {
  /** How much text the bar held as the composition began. */
  const from = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return {
    onCompositionStart: (event: CompositionEvent<HTMLInputElement>) => {
      clearTimeout(timer.current);
      from.current = event.currentTarget.value.length;
    },
    onCompositionEnd: (event: CompositionEvent<HTMLInputElement>) => {
      const input = event.currentTarget;
      if (input.value.length <= from.current) return;
      // Korean composes one syllable at a time, and the next begins in the same task. Leaving the
      // bar ends a composition too, and opens nothing.
      timer.current = setTimeout(() => {
        if (input.ownerDocument.activeElement === input) open();
      });
    },
  };
}

function ExpandedInput({
  inputRef,
  open,
  ...props
}: Omit<ComponentProps<'input'>, 'ref'> & {
  inputRef?: Ref<HTMLInputElement>;
  /** The view is open (not leaving): reopened while leaving, the input takes focus again. */
  open: boolean;
}) {
  const ref = useObjectRef(inputRef);
  const field = useSteadyRef(ref);
  // Take focus when the view opens, with the caret after the query. Only then: the app renders
  // at each letter, and may pass another ref each time.
  useEffect(() => {
    const input = field.current;
    if (!input || !open) return;
    input.focus({ preventScroll: true });
    input.setSelectionRange(input.value.length, input.value.length);
  }, [field, open]);
  return <input {...props} ref={ref} />;
}

function SearchView({
  view,
  state,
  rect,
  animateHeight,
  isExiting,
  exitProps,
  label,
  labelledBy,
  classNames,
  styles,
  field,
  resultsAnnouncement,
  children,
}: {
  view: 'docked' | 'full-screen';
  state: OverlayTriggerState;
  rect: BarRect;
  /** Whether the dropdown's height follows its content on a spring (not under reduced motion). */
  animateHeight: boolean;
  isExiting: boolean;
  exitProps: ReturnType<typeof usePresence>['exitProps'];
  label?: string;
  labelledBy?: string;
  classNames?: SearchBarClassNames;
  styles: ReturnType<typeof searchBarStyles>;
  field: (contentRef: RefObject<HTMLDivElement | null>) => ReactNode;
  resultsAnnouncement?: string;
  children: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const contentSizeRef = useRef<HTMLDivElement>(null);
  useContentHeight(
    contentRef,
    contentSizeRef,
    view === 'docked' && animateHeight && children != null,
  );
  const { modalProps, underlayProps } = useModalOverlay(
    { isDismissable: !isExiting },
    useNestedOverlayState(state),
    panelRef,
  );
  // Docked, it lies over a part of the page, as a list of options does.
  useOpenSurface(view === 'docked' ? 'popup' : 'modal', panelRef);
  const { dialogProps } = useDialog(
    { 'aria-label': label, 'aria-labelledby': label == null ? labelledBy : undefined },
    panelRef,
  );
  const exiting = isExiting || undefined;
  const panelProps = mergeProps(withoutInputMethodKeys(modalProps), dialogProps, { tabIndex: -1 });

  if (view === 'full-screen') {
    const vars = {
      '--m3-search-top': `${rect.top}px`,
      '--m3-search-left': `${rect.left}px`,
      '--m3-search-right': `${window.innerWidth - rect.right}px`,
      '--m3-search-bottom': `${window.innerHeight - rect.bottom}px`,
      '--m3-search-start': `${rect.rtl ? window.innerWidth - rect.right : rect.left}px`,
      '--m3-search-width': `${rect.width}px`,
      '--m3-search-height': `${rect.height}px`,
      '--m3-search-from-inset': rect.inset,
    } as CSSProperties;
    return (
      <div
        {...panelProps}
        {...exitProps}
        ref={panelRef}
        style={vars}
        data-tokens="md-comp-search-view"
        data-view="full-screen"
        data-exiting={exiting}
        className={styles.fullScreenPanel({ class: classNames?.view })}
      >
        <div data-exiting={exiting} className={styles.fullScreenHeader()}>
          {field(contentRef)}
        </div>
        <div
          ref={contentRef}
          tabIndex={-1}
          data-exiting={exiting}
          className={styles.fullScreenContent({ class: classNames?.content })}
        >
          {children}
        </div>
        <LiveStatus message={resultsAnnouncement} />
      </div>
    );
  }
  // The docked field widens by 12px on each side (M3 Expressive: margins 24dp → 12dp),
  // staying within the window and, unless the bar is wider already, 720px.
  const width = Math.min(rect.width + 2 * FOCUSED_GROWTH, Math.max(rect.width, MAX_WIDTH));
  const grow = (width - rect.width) / 2;
  const left = Math.max(0, Math.min(rect.left - grow, window.innerWidth - width));
  // The focused field is 56px whatever the collapsed bar's height (a consumer `h-*`),
  // centred on the bar and kept within the window.
  const top = Math.max(0, rect.top + (rect.height - FIELD_HEIGHT) / 2);
  // The panel morphs from the bar's bounds by these deltas (`dockedPanel`).
  const dockedVars = {
    '--m3-search-top': `${rect.top}px`,
    '--m3-search-left': `${rect.left}px`,
    '--m3-search-width': `${rect.width}px`,
    '--m3-search-height': `${rect.height}px`,
    '--m3-search-dx': `${left - rect.left}px`,
    '--m3-search-dy': `${top - rect.top}px`,
    '--m3-search-dw': `${Math.min(width, window.innerWidth) - rect.width}px`,
    '--m3-search-dh': `${FIELD_HEIGHT - rect.height}px`,
    '--m3-search-from-inset': rect.inset,
  } as CSSProperties;

  return (
    <>
      {/* Presence ends on the scrim's fade under reduced motion, else on the panel's motion. */}
      <div
        {...exitProps}
        aria-hidden="true"
        data-exiting={exiting}
        className={styles.scrim({ class: classNames?.scrim })}
      />
      <div {...underlayProps} data-exiting={exiting} className={styles.underlay()}>
        <div
          {...panelProps}
          {...exitProps}
          ref={panelRef}
          style={dockedVars}
          data-exiting={exiting}
          className={styles.dockedPanel({ class: classNames?.view })}
        >
          <div className={styles.dockedHeader()}>{field(contentRef)}</div>
          {children != null && (
            <div
              ref={contentRef}
              tabIndex={-1}
              data-tokens="md-comp-search-view"
              data-view="docked"
              data-exiting={exiting}
              className={styles.dropdown({ class: classNames?.content })}
            >
              {/* Measured, so the dropdown's height can follow it (`useContentHeight`). */}
              <div ref={contentSizeRef} className="flow-root">
                {children}
              </div>
            </div>
          )}
          <LiveStatus message={resultsAnnouncement} />
        </div>
      </div>
    </>
  );
}

/**
 * Keeps `--m3-search-content-height` on the dropdown at its content's height (plus the
 * dropdown's own padding and borders), so the dropdown's height animates as the results
 * change instead of jumping. While that height animates the dropdown doesn't scroll
 * (`data-resizing`), so a scrollbar never flashes in and rewraps the content.
 */
function useContentHeight(
  dropdownRef: RefObject<HTMLDivElement | null>,
  contentRef: RefObject<HTMLDivElement | null>,
  enabled: boolean,
) {
  useLayoutEffect(() => {
    const dropdown = dropdownRef.current;
    const content = contentRef.current;
    if (!enabled || !dropdown || !content) return;
    let measured = Number.NaN;
    const measure = () => {
      const style = getComputedStyle(dropdown);
      const frame =
        parseFloat(style.paddingTop) +
        parseFloat(style.paddingBottom) +
        parseFloat(style.borderTopWidth) +
        parseFloat(style.borderBottomWidth);
      const height = content.getBoundingClientRect().height + frame;
      // The content's box shifts by a fraction of a pixel as the panel moves; only a real
      // change of size restarts the height's spring.
      if (Math.abs(height - measured) < 0.5) return;
      measured = height;
      dropdown.style.setProperty('--m3-search-content-height', `${height}px`);
    };
    const resizing = (on: boolean) => (event: TransitionEvent) => {
      if (event.target !== dropdown || event.propertyName !== 'height') return;
      if (on) dropdown.dataset.resizing = '';
      else delete dropdown.dataset.resizing;
    };
    const start = resizing(true);
    const end = resizing(false);
    measure();
    dropdown.addEventListener('transitionrun', start);
    dropdown.addEventListener('transitionend', end);
    dropdown.addEventListener('transitioncancel', end);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(content);
    return () => {
      observer?.disconnect();
      dropdown.removeEventListener('transitionrun', start);
      dropdown.removeEventListener('transitionend', end);
      dropdown.removeEventListener('transitioncancel', end);
      dropdown.style.removeProperty('--m3-search-content-height');
      delete dropdown.dataset.resizing;
    };
  }, [dropdownRef, contentRef, enabled]);
}

/**
 * A polite live region inside the search view. It starts empty and takes the message a
 * moment later, so the first one is announced too, and again whenever it changes.
 */
function LiveStatus({ message }: { message?: string }) {
  const [text, setText] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setText(message ?? ''), 150);
    return () => clearTimeout(timer);
  }, [message]);
  return (
    <div role="status" className="sr-only">
      {text}
    </div>
  );
}
