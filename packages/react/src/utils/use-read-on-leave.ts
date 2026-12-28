import { useLayoutEffect, useRef, type RefObject } from 'react';

interface Unread {
  isEditable: boolean;
  /** The focus left the field while it couldn't be edited, its text not read. */
  isUnread: boolean;
  setUnread: (isUnread: boolean) => void;
  /** Something was typed since the text was last read: by Enter, say, before the focus leaves. */
  typedRef: RefObject<boolean>;
}

/**
 * Reads a typed text as the focus leaves its field (`onLeave`). A field disabled or made read-only
 * just before that (a form that saves by itself) can't take the text then, so it's read once the
 * field can be edited again, unless the person is back in it, or a reset is taking the text away.
 * A new value from the app has replaced the text by then, which leaves nothing to read. Nor does a
 * text Enter has read already: an app that locks the field while it saves, and answers later or not
 * at all, would be given it twice.
 *
 * Both are the latest there are: a field disabled while it has the focus gets its blur from React
 * Aria, by the handler of the render it was focused in, whose text is the one there was then.
 */
export function useReadOnLeave<T>(
  inputBox: RefObject<HTMLInputElement | HTMLTextAreaElement | null>,
  commit: () => T,
  { isEditable, isUnread, setUnread, typedRef }: Unread,
  resetting: RefObject<boolean>,
): { commitRef: RefObject<() => T>; onLeave: () => void } {
  const commitRef = useRef(commit);
  const isEditableRef = useRef(isEditable);
  useLayoutEffect(() => {
    commitRef.current = commit;
    isEditableRef.current = isEditable;
  });
  // Before the page is painted, and before `onInvalidChange` is told of a refusal that's gone.
  useLayoutEffect(() => {
    if (!isUnread || !isEditable) return;
    setUnread(false);
    if (!resetting.current && !inputBox.current?.matches(':focus')) commitRef.current();
  }, [isUnread, isEditable, setUnread, resetting, inputBox]);
  const onLeave = () => {
    if (!typedRef.current) return;
    if (isEditableRef.current) commitRef.current();
    else setUnread(true);
  };
  return { commitRef, onLeave };
}
