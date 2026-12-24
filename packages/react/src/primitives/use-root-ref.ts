'use client';

import { useMemo, type Ref, type RefCallback, type RefObject } from 'react';
import { mergeRefs, useObjectRef } from 'react-aria';

/**
 * A root's ref: the app's, `DomDirectionLocale`'s and one to read here. One callback for as long
 * as the app's ref is the same, so React attaches it once and runs the cleanup it returns; one
 * written in the JSX is called on every render.
 */
export function useRootRef<E extends HTMLElement>(
  ref: Ref<E> | undefined,
  directionRef: RefCallback<HTMLElement>,
): RefObject<E | null> {
  const merged = useMemo(
    () => mergeRefs<E>(ref, directionRef as RefCallback<E>),
    [ref, directionRef],
  );
  return useObjectRef<E>(merged);
}
