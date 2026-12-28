import type { ComponentAccessibility } from './types';

export const videoPlayer: ComponentAccessibility = {
  keyboard: [
    { keys: ['Space', 'K'], action: 'Plays or pauses; the mark says "Playing" or "Paused".' },
    { keys: ['Enter'], action: 'Plays or pauses too.', where: 'The picture' },
    {
      keys: ['Space, held'],
      action:
        'Plays at double speed (`holdPlaybackRate`) until it is let go. A short press plays or pauses as the key comes up.',
    },
    { keys: ['J', 'L'], action: 'Goes back or forward 10 seconds.' },
    { keys: ['Arrow Left', 'Arrow Right'], action: 'Goes back or forward 5 seconds.' },
    {
      keys: ['Arrow Up', 'Arrow Down'],
      action: 'Turns the volume up or down 5%. Down leaves a muted video muted.',
    },
    { keys: ['M'], action: 'Mutes or unmutes.' },
    { keys: ['F'], action: 'Enters or leaves full screen.' },
    { keys: ['C'], action: 'Turns captions on or off, with `captions`.' },
    { keys: ['0 to 9'], action: 'Goes to that tenth of the video: 5 to its middle.' },
    { keys: ['<', '>'], action: 'Slower or faster, through `playbackRates`.' },
    { keys: ['Shift + P'], action: 'Previous, with `onPrevious`.' },
    { keys: ['Shift + N'], action: 'Next, with `onNext`.' },
    {
      keys: ['R', 'Shift + R'],
      action: 'Turns the picture a quarter clockwise or back, with `rotatable`.',
    },
    { keys: ['T'], action: 'Theater, when it is offered.' },
    {
      keys: ['Arrow keys'],
      action: 'Move between what can be pressed, along a row and to the nearest in the next.',
      where: 'A panel',
    },
    {
      keys: ['Home', 'End'],
      action: 'Go to the first or the last in the row.',
      where: 'A panel',
    },
    { keys: ['?'], action: 'Opens the list of the keys that work (`shortcutsList`).' },
    {
      keys: ['Escape'],
      action:
        "Closes an open panel or the list of the keys, else leaves full screen (the browser's own).",
    },
  ],
  keyboardNotes: [
    'A held key acts once, the shortcuts of your own controls included; only the skips and the volume go on.',
    "The keys work while focus is inside the player (WCAG 2.1.4), in either case, and never with Alt, Control or Command, which stay the browser's.",
    'Space is left to a focused button, link or field; on the scrubber and the volume it plays and pauses.',
    "The keys work in a player inside a dialog too, such as a media viewer or a dialog of your own. A key pressed in the player's settings, or in a menu or dialog opened from the player, is theirs, and so is one pressed in a part inside the player that has keys of its own: a field, a `select`, an editable part, or a slider, spin button, radio group, tab list, menu bar, grid or tree of yours. The scrubber's and the volume's own keys (arrows, Page Up and Page Down, Home and End) never reach the player.",
    "`keys` turns all of the player's own keys off, or keeps a list of them. The keys of your own controls work whatever it says, but for one the player still uses itself, so turn those off yourself where a person can turn keys off (WCAG 2.1.4).",
    "Each button's tooltip shows its key, and the button carries `aria-keyshortcuts`; a `VideoPlayerControl` with `shortcut` shows and binds its own.",
  ],
  screenReader: {
    role: 'A `group` with `aria-roledescription` "Video player". Every control is a button; the scrubber ("Seek") and the volume ("Volume") are sliders.',
    name: "The player takes `aria-label` or `aria-labelledby` (one is required), the video's title. Each control has a name and a tooltip (`labels`).",
    states:
      'On and off controls (Captions, Autoplay, Theater, Fill the screen, Play on a television) report `aria-pressed` with a name that doesn\'t change; the tooltip says the state. Play, the sound button and full screen change their name ("Pause", "Unmute", "Exit full screen"). The scrubber is read in words, the volume as "Volume 55%". Settings reports `aria-haspopup="dialog"`, `aria-expanded` and, while open, `aria-controls`.',
    notes: [
      'What a key or a gesture did is said politely as it happens, the same words twice included ("Forward 10 seconds", "Volume 55%", "Captions on: English").',
      'With `skipMark="scrubber"` a run of skips is said once, as it ends ("Forward 15 seconds"), not press by press. When the scrubber\'s own arrows joined the run it says its new time instead, and no total. The pill holding the total is hidden from assistive tech.',
      'A turn is said and marked on the picture ("Rotated 90°", "Upright") whether it came from R, the Rotate button or the settings\' Rotate row.',
      'Failed and offline are said at once, in an alert region mounted with the player.',
      '"Resumed from…" is said in words ("Resumed from 12 minutes, 34 seconds").',
      'Captions are drawn by the player as plain text; their markup is never rendered.',
      "The time is a button named by what it shows (`labels.timePlayed`, `labels.timeLeft`); while the length isn't known it is text.",
      "What a person can't press is hidden: the scrubber's picture, curve and dots, the cards over Previous and Next, the progress line. Say in the page what a mark means if it matters.",
      'The panel is a `dialog` named by its `title`. A `VideoPlayerControl` with `panel` reports `aria-expanded`.',
      'A television\'s state is said as it changes ("Playing on Living room", `labels`).',
    ],
  },
  focus: [
    'An overlay that is `blocking` hides the controls and turns the keys off, and focus that was in the player moves into it: to what has `data-autofocus`, or to the overlay itself. Other overlays leave focus where it is.',
    "A panel takes the focus as it opens, on what has `data-autofocus` or else on its scrolling content, and gives it back to its button as it closes. In the small player focus stays on its control, or goes to Play where that control isn't drawn.",
    "The picture's own button and the big Play in the middle are out of the tab order: the bar's Play is the one keyboards reach. Where `layout` puts `playPause` in the middle, that Play is one of the controls, and a tab stop.",
    "Tab goes as the eye does, wherever `layout` puts the controls: the top start corner beside the top bar and then the bar (or the bar and then the corner, where it stands under it), the top end corner, an overlay, the middle, the foot's corners, the scrubber and the foot's bar.",
    'Hidden controls stay in the tab order; keyboard focus arriving shows them, and they stay while focus is among them.',
    'When Play in the middle, Replay, Try again, the resumed note or what `topEnd` holds goes while it has focus, focus moves first to the Play among the controls, without scrolling.',
    "Where `layout` puts Play in the middle, it keeps focus through a wait, and under a notice or the `ended` slot the middle's controls move to the foot with the focus. A control that leaves the bar as the player gets narrower hands its focus to Settings, or to Play.",
    'Every control shows the two-tone on-media focus ring (light inside a dark edge, 3:1 over any picture) on keyboard focus only.',
  ],
  touchTarget: [
    'Bar buttons are 48px wide in a 40px container from a 30rem player; a narrower player has 32px buttons with 2px between them, above the 24px of WCAG 2.5.8.',
    "For a coarse pointer the scrubber's slot is taller, the volume slider and Rotate are left out.",
    'Nothing needs a drag or a double tap alone (WCAG 2.5.7): the scrubber and the volume take single presses and keys, and J and L skip. The pinch that fills the screen has a row in the settings, or the `fill` control, and a button moves the small player from corner to corner.',
  ],
  motion: [
    "Under reduced motion the controls, the marks, the skip total's pill, the poster, the volume's opening and Rotate change at once; fades stay.",
    'An animated icon of yours passed through `icons` is told `reducedMotion`.',
    'A player with `inView="play"` doesn\'t start by itself under reduced motion.',
  ],
  consumer: [
    "Name the player with the video's title.",
    "Give captions for speech (`captions`, WebVTT), named by `label` where the language alone isn't enough.",
    'With `controlsWhilePaused={false}` or `tap="playPause"`, keep what a person needs in reach: a control that stays, or one beside the player.',
    'Give a `blocking` overlay a way on, a button in it, since the controls are out of reach under it, and a name (`aria-label`) where nothing in it takes the focus.',
    'Something that goes on by itself after a `VideoPlayerCountdown` waits while the pointer or the keyboard is on it (`paused`), or has a button that stops it (WCAG 2.2.1).',
    "With `doubleTap` of your own, give the same action a button, for people who can't double tap.",
    'Give an advertisement a `VideoPlayerSkip` or a control that names what is left, and keep Play in reach.',
    'With `autoPlay`, the video starts muted where the browser insists. With `inView="play"` it starts muted unless the person turned the sound on, or `muted={false}` asks for sound where the browser allows it. It can always be paused without turning the sound on.',
    "Name a locked speed preset's mark (`playbackRatePresets`) if it means something, and tell the person why the speed didn't change from `onPlaybackRatePresetPress`.",
    'Translate `labels`, or set them once for the app with a `LabelsProvider`: the player says many words, from its role description to the marks its keys leave.',
    'In forced-colours mode the containers, marks and notices are drawn on `Canvas` with a `CanvasText` border, and an on control has a `Highlight` ground.',
  ],
};
