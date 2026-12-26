import { useReducedMotion } from 'motion/react';
import { useSyncExternalStore } from 'react';

const subscribeNothing = () => () => undefined;

/**
 * Whether the person asked for reduced motion, for what a component draws with it. `false` on the
 * server, which can't know, and so in the render that takes up its HTML; the person's choice in
 * the render right after. Motion's `useReducedMotion` answers while hydrating already: React
 * leaves an attribute that differs as the server wrote it. Where only effects and handlers read
 * the choice, Motion's hook is enough.
 */
export function useHydratedReducedMotion(): boolean {
  const reducedMotion = useReducedMotion() === true;
  const isHydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  return isHydrated && reducedMotion;
}
