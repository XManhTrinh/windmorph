'use client';

import type { ReactElement } from 'react';
import type { Key } from 'react-aria';
import type { ReorderWhere } from '../../primitives/use-reorder';
import { Menu, MenuItem } from '../menu/Menu';

/** Props of the move menu a reorderable `List`'s handle opens. */
export interface ListReorderMenuProps {
  /** The menu's name: the handle's. */
  'aria-label': string;
  /** Move up, Move down, to the top, to the bottom: each with its words and icon. */
  items: { key: ReorderWhere; label: string; icon: ReactElement }[];
  /** The moves that lead nowhere from where the row is. */
  disabledKeys: ReorderWhere[];
  onAction: (where: ReorderWhere) => void;
  /** Classes for the menu's panel (`classNames.reorderMenu`). */
  className?: string | undefined;
}

/**
 * The handle's menu, in a module of its own so a list carries `Menu` only once it can be
 * reordered, and loads it as the handle comes into use (`lazyMenu`).
 */
export function ListReorderMenu({ items, onAction, className, ...props }: ListReorderMenuProps) {
  return (
    <Menu
      {...props}
      placement="bottom-end"
      {...(className && { classNames: { panel: className } })}
      onAction={(key: Key) => onAction(key as ReorderWhere)}
    >
      {items.map(({ key, label, icon }) => (
        <MenuItem key={key} leadingIcon={icon}>
          {label}
        </MenuItem>
      ))}
    </Menu>
  );
}
