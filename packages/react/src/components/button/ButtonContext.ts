'use client';

import type { Context } from 'react';
import { ContainerButtonContext } from '../../primitives/ButtonContext';
import type { Density } from '../../tokens/density';
import type { IconButtonVariant } from '../icon-button/icon-button-styles';
import type { ButtonShape, ButtonSize, ButtonVariant } from './button-styles';

/** Props a parent (such as a button group) shares with its buttons. A button's own props win. */
export interface ButtonContextValue {
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
  disabled?: boolean;
  /**
   * Default style of the `IconButton`s inside, where M3 calls for one other than the
   * filled default (e.g. `standard` in toolbars and app bars). An icon button's own
   * `variant` wins.
   */
  iconButtonVariant?: IconButtonVariant;
  /**
   * Density of the `IconButton`s inside, for a container that keeps its own size whatever the
   * density (an app bar, a toolbar, a search bar): `0` keeps their M3 size there. An icon
   * button's own `density` wins.
   */
  density?: Density;
  /** Position in a connected button group; set per child by `ButtonGroup`. */
  connected?: 'leading' | 'middle' | 'trailing';
}

// The context itself lives with the primitives, where `Overlay` can reach it to reset it, and
// takes its value's shape here; the only value set below this layer is the empty one.
/** What a container shares with the buttons inside it. Overlays reset it. */
export const ButtonContext = ContainerButtonContext as Context<ButtonContextValue>;

/** Selection state shared by toggle buttons in a selection group (see `ButtonGroup`). */
export { ToggleGroupStateContext } from '../../primitives/ButtonBase';

/**
 * The context of a container whose icon buttons are `standard` by default, as M3 shows
 * them in toolbars, app bars and search bars. These containers keep their size whatever
 * the density around them, so their icon buttons stay at density 0 too; in a search bar or field
 * with a density of its own they do as well, and only the space around them shrinks.
 */
export const standardIconButtons: ButtonContextValue = {
  iconButtonVariant: 'standard',
  density: 0,
};
