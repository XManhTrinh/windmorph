import type { ComponentAccessibility } from './types';

export const mediaGrid: ComponentAccessibility = {
  keyboard: [
    {
      keys: ['Tab'],
      action:
        'Moves focus to the list while it scrolls (the compact row), then to each tile in turn. Every tile is its own Tab stop.',
    },
    {
      keys: ['Arrow Left', 'Arrow Right'],
      action: 'Scrolls the compact row sideways while the list has focus.',
      where: 'On the list',
    },
    {
      keys: ['Enter', 'Space'],
      action:
        'Presses the tile: `onAction` gets its index and the tile, usually to open {@link MediaViewer} there, growing out of the tile (`origin`).',
      where: 'On a tile',
    },
  ],
  screenReader: {
    role: 'A `list` (`ul`) of list items, each holding a `button`.',
    name: 'The list is named by its required `aria-label` ("Photos"); each tile by its photo\'s `alt`, and a video tile by `labels.video` with its length in words ("Beach at noon, video, 1 minute, 24 seconds").',
    states: 'None. Screen readers read the number of items from the list.',
    notes: [
      'Only the first `max` photos are rendered, so the count is of the tiles shown.',
      "A video tile's poster, play mark and visible clock are hidden from assistive tech; its name says the length in words instead.",
      "A tile whose photo can't be loaded is still a button named by its `alt`, and still calls `onAction`. Its placeholder icon is hidden from assistive tech, and the failure is not announced on the tile.",
    ],
  },
  focus: [
    'While the compact row scrolls, the list itself is focusable (`tabIndex={0}`), so a keyboard can scroll it (WCAG 2.1.1). From medium windows up, where the grid does not scroll, it is not a Tab stop.',
    'On keyboard focus each tile shows a ring inside its edge in two tones, one light and one dark, so it shows on any photo and the row never clips it. Pointer presses show no ring.',
  ],
  touchTarget: [
    "In the compact row each tile is 112 × 112px (`tile-width`). From medium windows up a tile is a square of the grid's width divided by `columns` (3 by default), less the 4px gaps.",
  ],
  motion: [
    "Each tile shows the core's state layer over its photo (hover, focus) and the press ripple. Under reduced motion the ripple appears at full size without growing.",
  ],
  consumer: [
    "Name the list with `aria-label`, and give every photo and video an `alt` that says what it shows: it is the tile's only name.",
    'Give a video its `duration`, so its name says how long it runs, and translate `labels.video` (or set it once with a {@link LabelsProvider}).',
    'Open something useful from `onAction`, such as {@link MediaViewer} on that photo, so pressing a tile always does something.',
    'When `max` hides photos, offer a way to reach the rest, such as a "See all photos" link.',
    "A failed photo's tile still calls `onAction`: open something that says the photo can't be shown, as {@link MediaViewer} does, or offer another try.",
  ],
};
