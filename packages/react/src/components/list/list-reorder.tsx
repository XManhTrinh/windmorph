'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react';
import type { Key } from 'react-aria';
import { useLabels } from '../labels/use-labels';
import { IconButton } from '../icon-button/IconButton';
import { lazyMenu } from '../menu/lazy-menu';
import { MenuTrigger } from '../menu/menu-trigger';
import { usePageNumberFormatter } from '../../primitives/use-page-number-formatter';
import {
  useReorder,
  type ReorderMove,
  type ReorderResult,
  type ReorderWhere,
} from '../../primitives/use-reorder';
import { announcePolite, prepareAnnouncer } from '../../utils/announce';
import type { ListReorderMenuProps } from './list-reorder-menu';

/** Words a reorderable {@link List} says. A `LabelsProvider` sets them for the whole app. */
export interface ListLabels {
  /** A row's handle, named after the row. @default (name) => `Reorder ${name}` */
  handle: (name: string) => string;
  /** The move menu's item that moves the row one place up. @default "Move up" */
  moveUp: string;
  /** The move menu's item that moves the row one place down. @default "Move down" */
  moveDown: string;
  /** The move menu's item that moves the row to the top. @default "Move to top" */
  moveToTop: string;
  /** The move menu's item that moves the row to the bottom. @default "Move to bottom" */
  moveToBottom: string;
  /**
   * Said after each move, the numbers in the page's language.
   * @default (name, position, count) => `${name} moved to position ${position} of ${count}`
   */
  moved: (name: string, position: string, count: string) => string;
  /** Said after a drag is cancelled. @default (name) => `${name} was put back` */
  cancelled: (name: string) => string;
}

const DEFAULT_LABELS: ListLabels = {
  handle: (name) => `Reorder ${name}`,
  moveUp: 'Move up',
  moveDown: 'Move down',
  moveToTop: 'Move to top',
  moveToBottom: 'Move to bottom',
  moved: (name, position, count) => `${name} moved to position ${position} of ${count}`,
  cancelled: (name) => `${name} was put back`,
};

/** Where a reorderable list's handle sits in each row. */
export type ListReorderHandle = 'leading' | 'trailing';

/** What a reorderable list passes down to its rows. */
export interface ListReorderOptions {
  onReorder: (keys: Key[], move: ReorderMove<Key>) => void;
  handle: ListReorderHandle;
  icon: ReactElement | undefined;
  labels: Partial<ListLabels> | undefined;
  handleClassName: string | undefined;
  menuClassName: string | undefined;
}

/** Material Symbols `drag_indicator`, `arrow_upward`, `arrow_downward`, `vertical_align_top` and `_bottom` (Apache-2.0). */
const glyph = (d: string) =>
  function Glyph() {
    return (
      <svg viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true" focusable="false">
        <path d={d} />
      </svg>
    );
  };
const DragIndicatorIcon = glyph(
  'M360-160q-33 0-56.5-23.5T280-240q0-33 23.5-56.5T360-320q33 0 56.5 23.5T440-240q0 33-23.5 56.5T360-160Zm240 0q-33 0-56.5-23.5T520-240q0-33 23.5-56.5T600-320q33 0 56.5 23.5T680-240q0 33-23.5 56.5T600-160ZM360-400q-33 0-56.5-23.5T280-480q0-33 23.5-56.5T360-560q33 0 56.5 23.5T440-480q0 33-23.5 56.5T360-400Zm240 0q-33 0-56.5-23.5T520-480q0-33 23.5-56.5T600-560q33 0 56.5 23.5T680-480q0 33-23.5 56.5T600-400ZM360-640q-33 0-56.5-23.5T280-720q0-33 23.5-56.5T360-800q33 0 56.5 23.5T440-720q0 33-23.5 56.5T360-640Zm240 0q-33 0-56.5-23.5T520-720q0-33 23.5-56.5T600-800q33 0 56.5 23.5T680-720q0 33-23.5 56.5T600-640Z',
);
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

/** What a reorderable list's rows read. */
interface ListReorderValue {
  engine: ReorderResult<Key>;
  labels: ListLabels;
  handle: ListReorderHandle;
  icon: ReactElement | undefined;
  handleClassName: string | undefined;
  menuClassName: string | undefined;
  /** Moves a row; `handle` puts focus on its handle after (the handle's own menu). */
  moveBy: (key: Key, where: ReorderWhere, handle: boolean) => void;
  /** Fewer than two rows: nothing to order, so no handles. */
  single: boolean;
}

export const ListReorderContext = createContext<ListReorderValue | null>(null);

/** A row's moves, for {@link useListItemReorder}. */
const ListItemReorderContext = createContext<{
  move: (where: ReorderWhere) => void;
  canMove: (where: ReorderWhere) => boolean;
} | null>(null);

/** What {@link useListItemReorder} gives an item's own controls. */
export interface ListItemReorderActions {
  /** Moves the item up, down, to the top or to the bottom. Focus stays where it is. */
  move: (where: ReorderWhere) => void;
  /** Whether that move leads somewhere from where the item is. */
  canMove: (where: ReorderWhere) => boolean;
}

/**
 * Inside a reorderable {@link List}'s item (its `leading`, `trailing` or headline content): the
 * item's moves, for an app's own row menu (Move up and Move down beside its own actions). Focus
 * stays where it is, the move is said, and the item stays in view.
 */
export function useListItemReorder(): ListItemReorderActions {
  const value = useContext(ListItemReorderContext);
  if (!value) throw new Error('useListItemReorder must be used inside a reorderable List item.');
  return value;
}

/** Provides a row's moves to its content. */
export function ListItemReorderScope({ nodeKey, children }: { nodeKey: Key; children: ReactNode }) {
  const reorder = useContext(ListReorderContext);
  if (!reorder) return children;
  return (
    <ListItemReorderContext
      value={{
        move: (where) => reorder.moveBy(nodeKey, where, false),
        canMove: (where) => reorder.engine.canMove(nodeKey, where),
      }}
    >
      {children}
    </ListItemReorderContext>
  );
}

const ROW = (key: Key) => `[data-reorder-key="${CSS.escape(String(key))}"]`;

/**
 * The reorder of a grid list (docs/plans/list-reorder-step-2.md): the core's `useReorder`
 * engine, the words, the announcements and where focus goes. `null` when the list doesn't
 * reorder.
 */
export function useListReorder({
  options,
  keys,
  nameOf,
  isDisabled,
  listRef,
}: {
  options: ListReorderOptions | undefined;
  keys: Key[];
  nameOf: (key: Key) => string;
  isDisabled: (key: Key) => boolean;
  listRef: RefObject<HTMLElement | null>;
}): ListReorderValue | null {
  const enabled = options != null;
  const labels = useLabels('List', DEFAULT_LABELS, options?.labels);
  const numbers = usePageNumberFormatter();
  // Where focus goes after the next change of order: the moved row's handle, or nowhere.
  const focusAfter = useRef<{ key: Key; handle: boolean } | null>(null);
  // A dropped or put-back row settles on the fast spatial spring; rows making room during a
  // drag, and every move by action, slide on the default one. Motion tokens are 0 under
  // reduced motion, so the rows change place at once there.
  const [settling, setSettling] = useState(false);
  const onReorder = options?.onReorder;
  const single = keys.length < 2;
  const movable = useCallback(
    (key: Key) => enabled && !single && !isDisabled(key),
    [enabled, single, isDisabled],
  );
  const engine = useReorder<Key>({
    keys,
    listRef,
    isMovable: movable,
    onReorder: (next, move) => {
      announcePolite(
        labels.moved(nameOf(move.key), numbers.format(move.to + 1), numbers.format(next.length)),
      );
      onReorder?.(next, move);
    },
    onDragChange: ({ key, phase }) => {
      setSettling(phase !== 'start');
      if (phase === 'drop') focusAfter.current = { key, handle: true };
      if (phase === 'cancel') announcePolite(labels.cancelled(nameOf(key)));
    },
    slide: settling
      ? {
          duration: 'var(--md-sys-motion-spring-spatial-fast-duration)',
          easing: 'var(--md-sys-motion-spring-spatial-fast-easing)',
        }
      : {
          duration: 'var(--md-sys-motion-spring-spatial-default-duration)',
          easing: 'var(--md-sys-motion-spring-spatial-default-easing)',
        },
  });

  // The region is ready before the first move is said.
  useEffect(() => {
    if (enabled) prepareAnnouncer();
  }, [enabled]);

  const { canMove, move } = engine;
  const moveBy = useCallback(
    (key: Key, where: ReorderWhere, handle: boolean) => {
      if (!canMove(key, where)) return;
      setSettling(false);
      focusAfter.current = { key, handle };
      move(key, where);
    },
    [canMove, move],
  );

  // After a move the moved row's element may have moved in the page, which drops focus: it goes
  // to the row's handle (after a drop, or a move from the handle's menu), or back where it was
  // if that left the page (an app's own control), never to the page; the row stays in view.
  useLayoutEffect(() => {
    const next = focusAfter.current;
    const list = listRef.current;
    if (!next || !list) return;
    focusAfter.current = null;
    const row = list.querySelector<HTMLElement>(ROW(next.key));
    const handle = row?.querySelector<HTMLElement>('[data-slot="handle"]');
    const active = list.ownerDocument.activeElement;
    if (next.handle || !active || active === list.ownerDocument.body) {
      (handle ?? row)?.focus({ preventScroll: true });
    }
    row?.scrollIntoView?.({ block: 'nearest' });
  });

  if (!options) return null;
  return {
    engine,
    labels,
    handle: options.handle,
    icon: options.icon,
    handleClassName: options.handleClassName,
    menuClassName: options.menuClassName,
    moveBy,
    single,
  };
}

/**
 * A row's handle: the core's icon button, from which a drag starts, and which opens the move
 * menu on a press that didn't become a drag (a mouse opens a menu as it goes down, before a
 * drag could start, so the menu opens as the button comes up instead). Out of the grid's row
 * navigation: ↑ and ↓ on it still move between rows, and ← / → reach it.
 */
export function ListReorderHandle({
  nodeKey,
  name,
  disabled,
  className,
}: {
  nodeKey: Key;
  name: string;
  disabled: boolean;
  className: string;
}) {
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
        onAction={(where) => reorder.moveBy(nodeKey, where, true)}
        className={reorder.menuClassName}
      />
    </MenuTrigger>
  );
}
