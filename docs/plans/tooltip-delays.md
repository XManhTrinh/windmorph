# Tooltips: one setting for their delays, app-wide

Status: **approved 2026-12-18 (decisions 1A and 2A, and the touch long press's own timer), built.**

## The gap

`TooltipTrigger` opens at once (`openDelay` 0, as Compose) and closes 1500ms after the pointer leaves (`closeDelay`, the spec's "Both plain and rich tooltips disappear 1.5 seconds after navigating away from the target region"). With a mouse, moving across a row of icon buttons flashes a tooltip on each, and each lingers after the pointer has gone.

Both props exist on each trigger, but nothing sets them once for an app:

- an app repeats them on every `TooltipTrigger` and `RichTooltipTrigger` it writes;
- it can't reach the tooltips the components draw themselves: an icon button's or a FAB's label, a collapsed `ExtendedFab`, a closed `FabMenu`, `ToolbarFab`, the pickers' navigation buttons, and in Windmorph Pro the video player's controls, `ReorderList`'s handle, a `Tag` cut short and a data table's truncated text. All of them render the core's `TooltipTrigger` with its defaults.

## What React Aria already does

`useTooltipTriggerState` (react-stately 3.52) keeps one warm-up for the whole page:

- With `delay` above 0, the first hover waits for it; once a tooltip has shown, the next one opens at once, until `max(500ms, closeDelay)` after the last one closed. So "the next one nearby opens without the delay" comes with any `openDelay` above 0; nothing to build.
- Keyboard focus calls `open(true)`, which never waits; Escape closes; hovering the tooltip itself keeps it open (`useTooltip`'s hover calls `open(true)`, which clears the close timer).

## Decision 1: where the setting lives

| | What | For | Against |
|---|---|---|---|
| **A (proposed)** | `TooltipProvider` (main entry, a client component, context only): `<TooltipProvider openDelay={300} closeDelay={500}>`. A provider inside another sets its part of the page; the nearest wins, each value on its own. | The pattern of `LabelsProvider` and `LocaleProvider`; reaches every tooltip below it, the components' and Pro's, since they all render `TooltipTrigger`; works with `ThemeProvider` or `ThemeScope` alone | One more provider to wrap the app in |
| B | `tooltipDelays` on `ThemeProvider` and `ThemeScope`, beside `density` | No new export | `ThemeProvider` holds the person's choices and stores them (cookie or localStorage); delays are the app's, never stored. An app theming with `ThemeScope` alone needs it there too |
| C | In the theme definition (`createTheme`) | One place for the look | The theme is CSS variables; a trigger would read a computed style on every hover. Delays are behaviour, not look |

## Decision 2: a close delay too short to reach the tooltip

WCAG 1.4.13 (Content on Hover or Focus, "hoverable"): the pointer must be able to move onto the tooltip without it closing. The tooltip stays only because the close timer is still running when the pointer arrives (4px away, 12px with the caret). A `closeDelay` of 0 (already possible on one trigger today) closes it before then.

| | What |
|---|---|
| **A (proposed)** | Leaving by pointer waits at least 100ms, whatever `closeDelay` says, so the tooltip can always be reached. A value below that is raised to it, and the TSDoc says so |
| B | Leave it to the app, and say in the TSDoc that a short close delay fails 1.4.13 |

## API (with 1A and 2A)

```tsx
<ThemeProvider>
  <TooltipProvider openDelay={300} closeDelay={500}>
    {children}
  </TooltipProvider>
</ThemeProvider>
```

- `TooltipProvider`: `openDelay?: number` (left out, the default stays 0) and `closeDelay?: number` (left out, it stays 1500), `children`. Exported with `TooltipProviderProps`.
- **What wins:** a trigger's own `openDelay` (or its deprecated `delay`) and `closeDelay`, then the nearest `TooltipProvider`'s, then the defaults (0 and 1500). Unchanged without a provider.
- **Which tooltips:** `TooltipTrigger` and the transient `RichTooltipTrigger`, so every built-in tooltip of the core and Pro. A `persistent` rich tooltip opens by a press and closes by a press, Escape or a press outside: no delays, unchanged. `SubmenuTrigger`'s `openDelay` is a menu's and Pro's `NavigationRailGroup` flyout has its own hover delays: neither is a tooltip, so neither reads the provider.

## What doesn't change

- **Keyboard focus** opens at once, and a focused tooltip doesn't hide by itself (stays until blur, leave or Escape).
- **Escape** closes it.
- **Hovering the tooltip** keeps it open (WCAG 1.4.13), with decision 2.
- **The touch long press** keeps its 1500ms after the finger lifts. Today it closes through the trigger's `closeDelay`, so a provider's 500ms would shorten it: it gets a timer of its own (`CLOSE_DELAY`, then an immediate close), whatever the delays say.
- **No provider:** identical to today, so nothing changes for apps that don't add one.

## Checks

Vitest: the provider's delays on a plain and a transient rich tooltip, and on an icon button's built-in one; a trigger's own props win (both names); nested providers; the warm-up (a second trigger opens at once after the first showed, and waits again after the cool-down); focus opens at once with a provider's `openDelay`; Escape; the pointer moving onto the tooltip keeps it with a short `closeDelay` (decision 2); the long press still closing 1500ms after the lift with a provider's 500ms; nothing changes without a provider. Playwright: a row of icon buttons with 300 / 500, the first hover waiting and the next ones not, in Chromium. Docs: the tooltip page and its accessibility notes, `architecture.md`'s Tooltip section, and a changeset (`Added:`).

## Size

The provider is a context and a component; each trigger reads one context. A few hundred bytes gzipped on `IconButton`'s tooltip trigger, measured when built.
