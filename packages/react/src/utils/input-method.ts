import type { KeyboardEvent } from 'react';

/**
 * Whether a key is an input method's (Japanese, Chinese, Korean and others): Enter and the arrows
 * pick a word there, and aren't the component's. Safari ends the composition before the key that
 * ended it, so that one says so only by its key code, 229.
 */
export function isInputMethodKey({ nativeEvent }: Pick<KeyboardEvent, 'nativeEvent'>): boolean {
  return nativeEvent.isComposing || nativeEvent.keyCode === 229;
}
