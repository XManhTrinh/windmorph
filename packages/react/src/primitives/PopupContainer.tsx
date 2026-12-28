'use client';

import { createContext, useContext, type ReactNode } from 'react';

/** The element popups go into, for those a `PopupContainer` is around. */
export const PopupContainerContext = createContext<Element | null>(null);

export interface PopupContainerProps {
  /** Where the popups go; with `null`, where they would without this one. */
  element: Element | null;
  children: ReactNode;
}

/**
 * Draws the popups opened from inside it (menus, lists of options, docked pickers, tooltips) into
 * an element of yours: for something in the browser's top layer, such as a small video over the
 * page, where a popup drawn in the page would be under it. A dialog or a modal sheet opened from
 * inside still goes over the page, and so do the popups in that one.
 *
 * React Aria's `UNSAFE_PortalProvider` moves them all, dialogs too; around or inside this one, it
 * says where the dialogs go.
 *
 * @example
 * <PopupContainer element={small ? box : null}>{controls}</PopupContainer>
 */
export function PopupContainer({ element, children }: PopupContainerProps) {
  const outer = useContext(PopupContainerContext);
  return <PopupContainerContext value={element ?? outer}>{children}</PopupContainerContext>;
}
