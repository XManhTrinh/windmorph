'use client';

import { createContext, type ElementType } from 'react';

/** What a router's integration (`NextRouterProvider`) can do with a link when it is pressed. */
export interface LinkHandle {
  /** The app's own props on the link it gave (`render`); empty for `href`. */
  own: Readonly<Record<string, unknown>>;
  /** Whether this navigation is `press`'s, which was allowed already. Asking uses it up. */
  takePass: () => boolean;
  /** The link's full address on the page, origin included. */
  address: () => string;
  /**
   * Presses the link again so its router navigates with all of its options, without running the
   * handlers given to it a second time. `onMiss` runs when no link could take the press, as when
   * the link no longer leads to `address`.
   */
  press: (address: string, onMiss: () => void) => void;
}

export interface LinkContextValue {
  /** Draws a link given by `href`; `null` is the library's own `<a>`. */
  component: ElementType | null;
  /** Props only the app's router link understands, such as Next's `onNavigate`. */
  routerProps?: (link: LinkHandle) => Record<string, unknown>;
}

/** Who draws the library's links; `LinkProvider` and `NextRouterProvider` set it. */
export const LinkContext = createContext<LinkContextValue>({ component: null });
