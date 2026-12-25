import type { ComponentAccessibility } from './types';

export const collapse: ComponentAccessibility = {
  keyboard: {
    none: "It has no keys of its own: what opens and folds it is the app's control, and the keys are that control's.",
  },
  screenReader: {
    role: 'A plain `div` with no role; its content keeps its own roles.',
    name: 'None: it is a wrapper, not a named region.',
    states:
      'None of its own. Open, the content is read as part of the page; folded, it is unmounted, or with `keepMounted` kept as `hidden="until-found"`, so screen readers and Tab skip it either way.',
    notes: [
      'While it folds, the content it last showed stays on screen but is `inert`, so it is already out of reach.',
      'With `keepMounted`, find-in-page and a `#fragment` link still find the folded content, and it opens at once (calling `onOpenChange`) so the browser can scroll to the match. A page opened at a `#fragment` inside it, or a hash change to one, opens it and scrolls there.',
    ],
  },
  focus: [
    'Open, its content sits in the Tab order where the collapse is in the page. While folding it is `inert`, and once folded it is gone or hidden, so nothing in it can take focus.',
    "Opening does not focus the content. Folding with focus inside hands it back to the control that opened it, else to a `Collapse` that opens in its place (a form's next step), else to the control right after it or right before it, unless you move it. After a press the page doesn't scroll.",
    "Outside that next step, focus never goes to a text box, where it may open something or bring up a phone's keyboard: with only text boxes beside it, move focus yourself.",
  ],
  touchTarget: {
    none: "It has nothing to press; the control that opens it is the app's, with that control's own target.",
  },
  motion: [
    "It opens on the default spatial spring and folds over the same time on the default effects spring's easing, which never overshoots, so a folding height never bounces back open (`--wm-collapse-spring-duration`, `-spring-easing`, `-fold-easing`). Its content fades on the default effects spring (`-fade-duration`, `-fade-easing`).",
    "Under reduced motion the height no longer animates: an opening collapse appears at full height and fades in, and a folding one fades out where it is, over `--wm-collapse-fade-duration`, then goes (`onClosed` runs when the fade ends). One that folds as another opens goes at once, so what's below shifts once. Content shown from the start does not animate, unless `appear` is set.",
  ],
  consumer: [
    'What opens it is yours. For a disclosure, make it a button with `aria-expanded` and `aria-controls` pointing at the content.',
    'With `keepMounted`, pass `onOpenChange` so your control knows when find-in-page opened it, and keep its `aria-expanded` in step.',
    'If focus should go somewhere else when you fold it (to the reply just sent, say), move it yourself as you fold it.',
    'When opening it reveals a field the person asked for (a reply field), move focus into it yourself.',
    'For a stack of headers and panels, use Accordion, which does all of this for you.',
  ],
};
