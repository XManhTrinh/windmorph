import type { ComponentAccessibility } from './types';

export const mediaUploadGrid: ComponentAccessibility = {
  keyboard: [
    {
      keys: ['Tab'],
      action:
        "Moves focus into the grid, onto the last focused tile. From a tile, Tab moves through that tile's buttons, then out of the grid.",
    },
    {
      keys: ['Arrow Up', 'Arrow Down', 'Arrow Left', 'Arrow Right'],
      action:
        "Move between tiles: Left and Right along the order, Up and Down between rows in the `grid` layout. At the grid's edge they stop, without scrolling the page.",
      where: 'Between tiles',
    },
    {
      keys: ['Enter', 'Space'],
      action: 'Opens the file picker; Space as it comes back up, as on a button.',
      where: 'On the add tile',
    },
    {
      keys: ['Enter'],
      action:
        'Picks the tile up to move it (with `onReorder` and no `onAction`). The arrow keys then move between the places it can go, and the other tiles slide aside to show each one; Enter drops it there and Escape cancels, sliding them back.',
      where: 'On a photo or video',
    },
    {
      keys: ['Enter', 'Space'],
      action: 'Opens the tile (with `onAction`); Space as it comes back up.',
      where: 'On a photo or video',
    },
    {
      keys: ['Alt + Enter'],
      action:
        'Picks the tile up to move it when Enter opens it (`onAction` with `onReorder`); Option + Enter on Apple devices.',
      where: 'On a photo or video',
    },
  ],
  keyboardNotes: [
    'In right-to-left layouts Arrow Left and Arrow Right follow the reading direction.',
    'The corner buttons and the action menu keep their own keys, as any {@link IconButton} and {@link Menu} do.',
    'A held Space never scrolls the page, and a Space that went down elsewhere opens nothing.',
  ],
  screenReader: {
    role: "A `grid` of rows, one per tile, with the add tile last. Each tile's buttons are inside its row.",
    name: 'The grid is named by your `aria-label` or `aria-labelledby`. Each photo is named by its `alt`, a video by `labels.video` with its length in words ("Beach at noon, video, 2 minutes"), the add tile by `labels.add` ("Add photos"). The buttons are named `labels.remove` ("Remove Lake at dusk"), `labels.actions` ("Options for Lake at dusk") and `labels.retry` ("Retry"), and show that name as the icon button\'s own tooltip on hover and keyboard focus, without reading it twice.',
    states:
      'A tile that isn\'t uploaded yet says its state in its name, through `labels.withStatus(name, status, reason)`, so each language sets its own order and punctuation: "Lake at dusk, Waiting" (`labels.queued`), "Lake at dusk, Uploading, 40%" (`labels.uploading`), or "Lake at dusk, Couldn\'t upload. Too large" (`labels.failed` and the item\'s `error`); a tile\'s `statusText` stands in for the state\'s words. The progress indicator is named by the same words. While `disabled`, every button and the add tile are disabled.',
    notes: [
      'Moving a photo is React Aria\'s drag and drop: each step is announced, and the places it can go are read as "Insert between … and …".',
      'With `onAction` and `onReorder`, a tile is described by `labels.dragHint` ("Press Alt + Enter to start dragging.", "Option" on Apple devices, from `labels.altKey`) only while the keyboard is in use, from one hidden node beside the grid, so it is read once and never as the cell\'s text. A touch screen reader has no Alt key: it moves a tile from `itemActions`.',
      'The thumbnails are decorative (`alt=""`), and so are a video\'s play mark and length: the tile carries the name. The error strip on a photo is hidden, since the description already says it, and so is the "Drop photos to add them" overlay.',
      'Every word comes from `labels`.',
    ],
  },
  focus: [
    "The grid is one Tab stop: focus returns to the last focused tile. A focused tile shows M3's focus indicator inside its edge (a 3px `secondary` outline drawn inset), so a scrolling row never clips it.",
    'Removing a photo moves focus to the tile after it (which may be the add tile), or else the one before it, without scrolling the page. Retry keeps focus on the photo.',
    "When a photo's Options menu closes (Escape, a choice, a press outside), focus returns to its Options button; a choice that removes the photo (an app's Delete) moves focus to the next tile, as its remove button does, in a dialog or a sheet too.",
    'A drag moves no focus: a pointer drag leaves it where it was, and during a keyboard drag it is on the hidden place indicators. After the drop, focus returns to the moved tile.',
  ],
  touchTarget: [
    "Tiles are square: a third to a fifth of the grid's width (2 columns below 280px, 3 below 600px, 4 up to 839px, 5 from 840px), so they stay 88px or more, or 112px in the `row` layout.",
    "The remove, action menu and retry buttons are extra-small icon buttons (32px tall) with an invisible 48 × 48px touch target. They stay at density 0 in a dense theme, and a failed photo's Retry takes the start corner (the action menu steps aside), so no two targets overlap.",
    'A mouse drags a photo to move it; on touch a long press picks it up, so the page still scrolls. The keyboard can do the same, and dropping files from the computer has the add tile as its alternative.',
  ],
  motion: [
    'When the order changes, tiles slide to their new places, and new tiles grow and fade in. Under reduced motion nothing moves, but a new photo still fades in (it only stops growing).',
    "While a photo is dragged, the other tiles slide aside to open the place it will land, and back when the drag is cancelled; under reduced motion they jump there instead. The dragged photo's dim fades on the effects spring, and the drop overlay fades in. The press ripple on the add tile and on a photo being picked up appears at full size without growing.",
  ],
  consumer: [
    "Name the grid with `aria-label` or `aria-labelledby`, and give every photo an `alt`: it names the tile and its buttons, so it can't be empty.",
    'Pass `labels` from your translations, or set them once for the app with a {@link LabelsProvider}; `uploading`, `remove`, `actions`, `video` and `withStatus` are functions, so the words can go in any order. Translate `queued`, `dragHint` and `altKey` too (`dragHint` may be a function handed `altKey`, so one translation fits every device), and name videos in `add` and `dropHere` when `accept` takes them.',
    'With `onAction`, give keyboard and touch screen reader users a way to reorder that needs no drag: a Move earlier and Move later entry in `itemActions`.',
    'Pass `onReorder` only when the order matters, and set `disabled` while the post is being sent.',
    'Give a failed photo an `error` that says why ("Too large (max 10 MB)") and pass `onRetry` when trying again can help; set `retryable: false` on a tile where it can\'t, so it offers no Retry.',
    'The grid announces nothing when it refuses files (off `accept`, or past `maxItems`): handle `onFilePick` (or `onFileReject`) and say why in words a screen reader hears too, such as a snackbar or a status line, once for the whole pick or drop.',
    'In forced-colours mode tiles and the drop outline use system colours, and the dragged tile a dashed `Highlight` edge; keep `classNames` overrides from removing them.',
    'Give custom icons (`removeIcon`, `retryIcon`, `actionsIcon`, `addIcon`, `playIcon`, `videoIcon`) no name of their own: the buttons and tiles are named by `labels`.',
  ],
};
