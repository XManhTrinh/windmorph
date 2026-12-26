import { useSyncExternalStore } from 'react';

const subscribeToNothing = () => () => undefined;

/**
 * Whether what this renders may differ from the server's HTML: `false` on the server and in the
 * render that takes its HTML up, `true` in the render right after. A component the browser mounts
 * reads `true` from its first render, so it draws once. For what only the browser knows, such as the
 * person's settings or their clock.
 */
export function useIsHydrated(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
}
