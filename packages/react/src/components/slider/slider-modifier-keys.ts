import { useRef, type HTMLAttributes, type KeyboardEvent } from 'react';

/** Whether a key is pressed with Alt, Control or Command: the browser's (Back) or the app's. */
export const withModifier = (event: KeyboardEvent) =>
  event.altKey || event.ctrlKey || event.metaKey;

/**
 * React Aria's props for a slider's track or thumb, not hearing a key pressed with a modifier.
 * Both take an arrow whatever is held with it, move the slider and prevent the key, so Alt + ←
 * on a slider never went back (2026-12-25). The key goes on to the page's own listeners.
 */
export function plainKeys<Props extends object>(props: Props): Props {
  const { onKeyDown } = props as HTMLAttributes<HTMLElement>;
  if (!onKeyDown) return props;
  return {
    ...props,
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (!withModifier(event)) onKeyDown(event);
    },
  };
}

/**
 * For the element around a slider's input: the browser's own range takes a step on an arrow with
 * a modifier all the same, as it handles the key, and that change isn't the person's.
 */
export function useIgnoredNativeStep(): Pick<
  HTMLAttributes<HTMLElement>,
  'onKeyDownCapture' | 'onChangeCapture'
> {
  const ignoring = useRef(false);
  return {
    onKeyDownCapture: (event) => {
      if (!withModifier(event)) return;
      ignoring.current = true;
      setTimeout(() => {
        ignoring.current = false;
      });
    },
    onChangeCapture: (event) => {
      if (ignoring.current) event.stopPropagation();
    },
  };
}
