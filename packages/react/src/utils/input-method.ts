import type { KeyboardEvent, KeyboardEventHandler } from 'react';

/**
 * Whether a key is an input method's (Japanese, Chinese, Korean and others): Enter and the arrows
 * pick a word there, Escape cancels it, and none is the component's. Safari ends the composition
 * before the key that ended it, so that one says so only by its key code, 229.
 */
export function isInputMethodKey({ nativeEvent }: Pick<KeyboardEvent, 'nativeEvent'>): boolean {
  return nativeEvent.isComposing || nativeEvent.keyCode === 229;
}

/**
 * React Aria's props for a text box, or for an overlay around one, that leave an input method its
 * keys: React Aria reads `isComposing` alone, so in Safari the Escape that cancels a word cleared
 * a search or closed the dialog around it. An app's own handler, merged beside these, hears them.
 */
export function withoutInputMethodKeys<
  Props extends { onKeyDown?: KeyboardEventHandler<never> | undefined },
>(props: Props): Props {
  const onKeyDown = props.onKeyDown as KeyboardEventHandler | undefined;
  if (!onKeyDown) return props;
  return {
    ...props,
    onKeyDown: (event: KeyboardEvent) => {
      if (!isInputMethodKey(event)) onKeyDown(event);
    },
  };
}
