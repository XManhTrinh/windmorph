import type { ComponentAccessibility } from './types';

export const videoPlayerParts: ComponentAccessibility = {
  keyboard: [
    {
      keys: ["The player's keys"],
      action:
        "Space, K, J, L, the arrows, M, F, C, the digits and the rest work as in `VideoPlayer`, whichever parts are there: a key doesn't need its button.",
      where: 'Anywhere in the root',
    },
    {
      keys: ['Enter', 'Space'],
      action: 'Plays or pauses.',
      where: 'The picture, where the player has no Play among its parts',
    },
    {
      keys: ['Arrow Left', 'Arrow Right'],
      action: 'Goes back or forward by `step`: 5 seconds, or your own.',
      where: 'The scrubber',
    },
    {
      keys: ['Arrow keys', 'Home', 'End'],
      action: 'Move between what can be pressed: along a row, to the next one, to its ends.',
      where: 'A panel',
    },
    { keys: ['Escape'], action: 'Closes the panel.', where: 'A panel' },
  ],
  keyboardNotes: [
    'What stands beside the frame, still in the root, has the keys too: Space is left to a focused button, link or field.',
    '`keys` on the root says which of them work, so a list of short videos can keep Up and Down for itself.',
  ],
  screenReader: {
    role: 'The root is a `group` with `aria-roledescription` "Video player". Each part has the role it has in `VideoPlayer`: buttons, sliders, and a panel that is a `dialog`.',
    name: "The root takes `aria-label` or `aria-labelledby` (one is required), the video's title. The parts name themselves (`labels` on the root).",
    states: 'As in `VideoPlayer`: `aria-pressed`, `aria-expanded`, and the time read in words.',
    notes: [
      'What a key or a gesture did is said by the frame itself, with or without `VideoPlayerMiddle`.',
      "`VideoPlayerProgress` is hidden from assistive tech: the scrubber's time says the same.",
      'A failure and a lost connection are said by the frame, at once. The words on the picture and Try again are in `VideoPlayerMiddle`.',
    ],
  },
  focus: [
    'Tab goes through the parts in the order you write them. Write them as they are seen, top to foot, so focus moves the way the eye does.',
    'Hidden controls stay in the tab order; keyboard focus arriving shows them, and they stay while focus is among them.',
    'When a part that holds focus goes, focus moves to Play, or to the frame where the player has none. It never drops to the page.',
    'Parts show the two-tone on-media focus ring. What you put beside the frame has the ring of its own component.',
  ],
  touchTarget: [
    "The buttons have `VideoPlayer`'s sizes: 48px wide from a 30rem player, 32px in a narrower one.",
    'On the edge, the line is thin and its target is taller than it looks, more so for a finger.',
    'A swipe is never the only way: the scrubber takes single presses and keys, and the two-finger gesture that fills the screen comes with a button for one finger.',
  ],
  motion: [
    'Under reduced motion the parts change at once, as in `VideoPlayer`, and `VideoPlayerProgress` moves only as the video reports its time.',
    'A player with `inView="play"` doesn\'t start by itself under reduced motion.',
  ],
  consumer: [
    "Name the root with the video's title.",
    'Keep a way to pause: `VideoPlayerPlay`, `VideoPlayerMiddle` or the picture as a button. A video that plays by itself for more than 5 seconds needs one (WCAG 2.2.2).',
    'Where a tap plays and pauses, no tap brings the controls: put those a person needs in a row with `alwaysShown="touch"`.',
    "Give a `doubleTap` of your own a button as well, such as Like in the row, for people who can't double tap.",
    'Include `VideoPlayerCaptions` with `captions`, and a way to turn them on: `VideoPlayerCaptionsButton` or the settings.',
    'Hold a `VideoPlayerCountdown` (`paused`) while someone is on what it goes on from, or give a button that stops it (WCAG 2.2.1).',
    'Give words over the picture a ground: `wm-on-media-container`, or `topShade` for the top row.',
  ],
};
