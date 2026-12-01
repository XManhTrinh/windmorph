'use client';

import { useContext, useLayoutEffect, useRef, useState } from 'react';
import { IconButton } from '../icon-button/IconButton';
import { lazyMenu } from '../menu/lazy-menu';
import { MenuTrigger } from '../menu/menu-trigger';
import { DragIndicatorIcon, ListReorderContext, type ListReorderHandleProps } from './list-reorder';
import type { ListReorderMenuProps } from './list-reorder-menu';

/** Material Symbols `arrow_upward`, `arrow_downward`, `vertical_align_top` and `_bottom` (Apache-2.0). */
const glyph = (d: string) =>
  function Glyph() {
    return (
      <svg viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true" focusable="false">
        <path d={d} />
      </svg>
    );
  };
const UpIcon = glyph('M440-160v-487L216-423l-56-57 320-320 320 320-56 57-224-224v487h-80Z');
const DownIcon = glyph('M440-800v487L216-537l-56 57 320 320 320-320-56-57-224 224v-487h-80Z');
const TopIcon = glyph(
  'M160-760v-80h640v80H160Zm280 640v-408L336-424l-56-56 200-200 200 200-56 56-104-104v408h-80Z',
);
const BottomIcon = glyph(
  'M160-120v-80h640v80H160Zm320-160L280-480l56-56 104 104v-408h80v408l104-104 56 56-200 200Z',
);

const moveMenu = lazyMenu<ListReorderMenuProps>(() =>
  import('./list-reorder-menu').then((module) => module.ListReorderMenu),
);

/**
 * A row's handle, in a module of its own so a list carries `IconButton` only once it can be
 * reordered: the core's icon button, from which a drag starts, and which opens the move menu on
 * a press that didn't become a drag (a mouse opens a menu as it goes down, before a drag could
 * start, so the menu opens as the button comes up instead). Out of the grid's row navigation:
 * ↑ and ↓ on it still move between rows, and ← / → reach it.
 */
export function ListReorderHandle({ nodeKey, name, disabled, className }: ListReorderHandleProps) {
  const reorder = useContext(ListReorderContext);
  const [open, setOpen] = useState(false);
  // The press under way: the menu opens only on one that didn't become a drag.
  const press = useRef({ down: false, dragged: false });
  const dragged = reorder?.engine.dragged === nodeKey;
  useLayoutEffect(() => {
    if (dragged) press.current.dragged = true;
  }, [dragged]);
  if (!reorder) return null;
  const { engine, labels } = reorder;
  const pointer = engine.handleProps(nodeKey);
  const label = labels.handle(name);
  const items: ListReorderMenuProps['items'] = [
    { key: 'up', label: labels.moveUp, icon: <UpIcon /> },
    { key: 'down', label: labels.moveDown, icon: <DownIcon /> },
    { key: 'top', label: labels.moveToTop, icon: <TopIcon /> },
    { key: 'bottom', label: labels.moveToBottom, icon: <BottomIcon /> },
  ];
  return (
    <MenuTrigger
      open={open}
      onOpenChange={(next) => {
        // A pointer opens it as it comes up, and only if it didn't drag.
        if (next && (press.current.down || press.current.dragged)) return;
        setOpen(next);
      }}
    >
      <IconButton
        variant="standard"
        size="xs"
        icon={reorder.icon ?? <DragIndicatorIcon />}
        aria-label={label}
        disabled={disabled}
        data-slot="handle"
        data-dragged={dragged || undefined}
        className={className}
        style={pointer.style}
        onPointerDown={(event) => {
          press.current = { down: true, dragged: false };
          pointer.onPointerDown(event);
        }}
        onPointerUp={(event) => {
          const { dragged: moved } = press.current;
          press.current.down = false;
          // A touch opens it through the trigger's own press, as the finger lifts.
          if (!moved && event.pointerType !== 'touch') setOpen(true);
        }}
        onKeyDown={() => {
          // A key press after a drag opens the menu as any other.
          press.current = { down: false, dragged: false };
        }}
      />
      <moveMenu.Component
        aria-label={label}
        items={items}
        disabledKeys={items
          .filter(({ key }) => !engine.canMove(nodeKey, key))
          .map(({ key }) => key)}
        // Focus goes back with the menu closing: to the moved row, the grid list's tab stop.
        onAction={(where) => reorder.moveBy(nodeKey, where, false)}
        className={reorder.menuClassName}
      />
    </MenuTrigger>
  );
}
