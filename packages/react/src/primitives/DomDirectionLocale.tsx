'use client';

import { useCallback, useMemo, useRef, useState, type ReactNode, type RefCallback } from 'react';
import { I18nProvider, useLocale } from 'react-aria';
import { localeWithDirection } from './locale-with-direction';
import { PageLocaleContext, usePageLocaleInfo } from './use-page-locale';

type Direction = 'ltr' | 'rtl';

/** Each document's one observer, and what to read again when a `dir` in it changes. */
const watched = new WeakMap<Document, { observer: MutationObserver; reads: Set<() => void> }>();

/**
 * Calls `read` when any `dir` in the page changes: the page's own, or one on a region around the
 * element. One observer for every component on the page, which costs nothing until then.
 */
function watchDir(page: Document, read: () => void): () => void {
  let watch = watched.get(page);
  if (!watch) {
    const reads = new Set<() => void>();
    const observer = new MutationObserver(() => reads.forEach((each) => each()));
    observer.observe(page, { attributes: true, attributeFilter: ['dir'], subtree: true });
    watch = { observer, reads };
    watched.set(page, watch);
  }
  const { observer, reads } = watch;
  reads.add(read);
  return () => {
    reads.delete(read);
    if (reads.size > 0) return;
    observer.disconnect();
    watched.delete(page);
  };
}

/**
 * The direction an element is laid out in, and the ref to put on it: the locale's until it's
 * attached, then its computed one, read again when a `dir` in the page changes (2026-12-26: an
 * app that switches between a left-to-right and a right-to-left language left the arrow keys the
 * old way round). A `direction` in CSS alone is read as the element attaches.
 */
export function useDomDirection(): [Direction, RefCallback<HTMLElement>] {
  const { direction: localeDirection } = useLocale();
  const [direction, setDirection] = useState<Direction>(localeDirection);
  const unwatch = useRef<(() => void) | null>(null);
  // Called with null too, never through a cleanup: components call it from refs of their own.
  const directionRef = useCallback<RefCallback<HTMLElement>>((element) => {
    unwatch.current?.();
    unwatch.current = null;
    if (!element) return;
    const read = () => setDirection(getComputedStyle(element).direction === 'rtl' ? 'rtl' : 'ltr');
    read();
    unwatch.current = watchDir(element.ownerDocument, read);
  }, []);
  return [direction, directionRef];
}

export interface DomDirectionLocaleProps {
  /**
   * Renders the content. Attach the ref to the element whose laid-out direction should
   * drive React Aria (usually the component's root).
   */
  children: (directionRef: RefCallback<HTMLElement>) => ReactNode;
}

/**
 * Gives React Aria the page's locale with `direction`, and keeps the page's for the components'
 * own formatting (`usePageLocale`). Internal: Tabs, menus and {@link DomDirectionLocale}.
 */
export function DirectionLocale({
  direction,
  children,
}: {
  direction: Direction;
  children: ReactNode;
}) {
  const page = usePageLocaleInfo();
  const directed =
    direction === page.direction ? page.locale : localeWithDirection(page.locale, direction);
  const value = useMemo(
    () => ({ locale: page.locale, direction: page.direction, directed }),
    [page.locale, page.direction, directed],
  );
  return (
    <PageLocaleContext.Provider value={value}>
      <I18nProvider locale={directed}>{children}</I18nProvider>
    </PageLocaleContext.Provider>
  );
}

/**
 * React Aria takes keyboard direction from its locale, not the DOM `dir`. This reads the
 * element's computed direction and, when it differs from the locale's, gives React Aria the same
 * locale in that direction ({@link localeWithDirection}). The components' own dates, times and
 * numbers inside, and `useLocale`, keep the page's locale; only React Aria's own words follow
 * the directed one.
 */
export function DomDirectionLocale({ children }: DomDirectionLocaleProps) {
  const [direction, directionRef] = useDomDirection();
  return <DirectionLocale direction={direction}>{children(directionRef)}</DirectionLocale>;
}
