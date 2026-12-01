'use client';

import { lazyMenu } from '../menu/lazy-menu';
import type { OverflowMenuListProps } from './overflow-menu-list';

const overflowMenu = lazyMenu<OverflowMenuListProps>(() =>
  import('./overflow-menu-list').then((module) => module.OverflowMenuList),
);

/**
 * Starts loading the overflow menu's module (and `Menu` with it), once; later calls return
 * the same promise.
 */
export const preloadOverflowMenu = overflowMenu.preload;

/**
 * `ButtonGroup`'s overflow menu, whose code loads only once a button folds: a group without
 * `overflow`, or whose buttons all fit, never carries `Menu`. It sits inside the indicator's
 * `MenuTrigger` and is rendered only while something is folded (see `lazyMenu` for how it
 * loads, opens and fails).
 */
export const LazyOverflowMenuList = overflowMenu.Component;
