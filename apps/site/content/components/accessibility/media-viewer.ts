import type { ComponentAccessibility } from './types';

export const mediaViewer: ComponentAccessibility = {
  keyboard: [
    {
      keys: ['Tab', 'Shift + Tab'],
      action:
        "Move between the controls: Close, the zoom button, your `actions`, a video's player, Previous and Next, and an expandable caption. Hidden controls show again as the focus reaches one. Focus stays in the viewer; from inside a player, Tab moves on to Previous and Next.",
    },
    {
      keys: ['Arrow Left', 'Arrow Right'],
      action: 'Show the previous or next item. While a photo is zoomed, they pan it instead.',
    },
    {
      keys: ['Arrow Up', 'Arrow Down'],
      action: 'Pan the photo while zoomed. Unzoomed, they do nothing.',
    },
    { keys: ['Home', 'End'], action: 'Show the first or last item.' },
    {
      keys: ['Arrow Up', 'Arrow Down', 'Page Up', 'Page Down'],
      action: 'Scroll an expanded caption that is longer than its space.',
      where: 'On the caption',
    },
    { keys: ['+', '-'], action: 'Zoom in or out (`=` and `_` work too). Nothing on a video.' },
    { keys: ['0'], action: 'Resets the zoom. Nothing on a video.' },
    { keys: ['Escape'], action: 'Closes the viewer.' },
    {
      keys: ['Enter', 'Space'],
      action:
        'Press the focused control, or expand and collapse a cut caption. While the controls are hidden, the first press only brings them back.',
    },
  ],
  keyboardNotes: [
    "With focus inside a video's player, every key is the player's own, Home and End included (the {@link VideoPlayer} page lists them); the viewer's keys work again once focus leaves the player, and Tab moves on to Previous and Next.",
    'In right-to-left layouts Arrow Left and Arrow Right swap, so Arrow Left shows the next item.',
    'Hold Shift while panning to move four times as far (48px a press, 192px with Shift).',
    "The viewer's keys are ignored when Alt, Ctrl or ⌘ is held, and inside text fields or content portalled from `actions`, such as an open menu.",
  ],
  screenReader: {
    role: "A modal `dialog`: the core's full-screen `Dialog`.",
    name: 'Its required `aria-label` or `aria-labelledby` ("Photos from Alex\'s post").',
    states:
      'A cut caption is a `button` with `aria-expanded`. The zoom button is named for what it does next: `labels.zoomIn`, then `labels.zoomOut`. With `zoomControl="pair"` each of the two is disabled when it can go no further. Previous on the first item and Next on the last are disabled, and can still be focused (`aria-disabled`).',
    notes: [
      'The position ("Photo 2 of 7", `labels.position`) is a polite live region, read when the item changes. The short count shown in its place ("2 / 7", `labels.count`) is hidden from assistive tech. A single item has neither. In a set with a video the position reads "2 of 4", and `labels.position` is handed the open item\'s kind.',
      'Controls that have faded away stay in the page and in reach: a screen reader finds each one and its press works at once.',
      'A video\'s slide is named "Video: …" from its `alt` (`labels.video`), and its player by the `alt` too. Before the player has loaded, Play on the poster is named `labels.play` and the loading indicator `labels.loading`; a player that can\'t be loaded shows `labels.videoError` in a live region, with Try again (`labels.retry`). A poster beside the open item, and its play mark, are hidden from assistive tech.',
      'The current photo is read by its `alt`. The preloaded photos on each side are hidden from assistive tech (`aria-hidden`, `inert`).',
      "With no caption, the alt text is also shown as the caption (unless `captionFallback` is `none`), hidden from screen readers (`aria-hidden`) since the photo is already named by it; if it's cut, its expand button is named by `labels.description`.",
      "Every control's name is also its tooltip, the core icon button's own, so it isn't read twice.",
      "A photo that can't be loaded shows `labels.error` in its place.",
      'The page behind is hidden from assistive tech while the viewer is open.',
      "Back (the browser's Back button, Android's back gesture, the iPhone's edge swipe) closes the viewer instead of leaving the page, as Escape does: it adds one history entry while it's open. `closeOnBack={false}` leaves Back to the page.",
    ],
  },
  focus: [
    'When it opens, focus moves to its first control (Close), as in any core dialog, and Tab and Shift + Tab stay inside it until it closes. When it closes, focus returns to the element that had it, usually the thumbnail that opened it.',
    "When the item changes while focus is inside a video's player, or the part of a video's slide that held it goes (Play on the poster, the loading indicator, Try again), focus moves to the viewer, never to the page.",
    "At the first and the last item the arrow that leads nowhere is grayed and keeps the focus. With `arrows={{ ends: 'hide' }}` it goes: pressing one to get there moves focus to the other; otherwise focus falls back to the viewer, so the keys keep working.",
    "The controls don't fade by themselves while the keyboard's focus is on one of them.",
    'With `zoomControl="pair"`, when the focused zoom button becomes disabled, focus moves to the other after a press, or to the viewer after a key.',
    "Every control shows M3's focus indicator on keyboard focus. On Previous, Next and a video's Try again it is a light ring between dark edges, so it shows over any photo.",
  ],
  touchTarget: [
    'Close, the zoom button and icon buttons in `actions` are small icon buttons (40px) with an invisible 48 × 48px touch target, kept at density 0 whatever the theme density. Previous and Next are discs of 40px on a phone and 48px in wider windows, always 48 × 48px to press.',
    'Previous and Next show on every window size, so moving between photos never needs a swipe (WCAG 2.5.7). They are out of the way while a video’s settings or its list of keys is open, or its scrubber is dragged.',
    'On touch a swipe down closes the viewer, which the Close button also does. A double-tap or double-click, a pinch, or Ctrl or ⌘ with the wheel zooms, as the zoom button and keys do. Two fingers sideways on a trackpad move to the next item, as Next does.',
  ],
  motion: [
    "It opens and closes with the core full-screen dialog's motion: it slides up and fades in, or, given an `origin`, grows out of that thumbnail and shrinks back into it (the M3 container transform). Under reduced motion it only fades.",
    'Under reduced motion no video starts by itself, even the one the viewer opened on.',
    'Photos slide to the next one and zoom eases into place; under reduced motion both snap. While a finger or pointer is down they follow it without easing.',
    'The top bar, the arrows and the caption fade away while nobody uses them, and fade under reduced motion too. `controlsHide="never"` keeps them.',
  ],
  consumer: [
    'Name the viewer with `aria-label` or `aria-labelledby`, and give every photo and video an `alt` that says what it shows.',
    "Give a video with speech caption tracks (`captions`), and translate the player's words through `playerProps.labels` or the provider.",
    'Leave `autoPlay` on only when opening the viewer means "watch this": the opened video starts, muted where the browser insists.',
    'Pass `labels` from your translations: every word it shows or announces comes from there, including the count and the position.',
    'Give every control in `actions` a name; an icon button needs an `aria-label`.',
    'Open it from a real control, such as a {@link MediaGrid} tile, so focus has somewhere to return to.',
    'Name the expand button of an alt-text caption with `labels.description` in your language.',
  ],
};
