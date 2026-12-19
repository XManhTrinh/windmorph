import { createContext, type ReactNode } from 'react';

/**
 * Something drawn over a {@link TextField}'s input, in the same box and text style, hidden from
 * assistive technology and taking no presses: a typed date's still-to-type format ("MM/YYYY").
 * A field under a provider always has the overlay's box, empty while `content` is, so its input
 * is never moved to another parent (and remounted, losing focus) as the content comes and goes.
 * Internal: the library's own fields provide it, and it isn't exported.
 */
export const InputOverlayContext = createContext<{ content: ReactNode } | null>(null);
