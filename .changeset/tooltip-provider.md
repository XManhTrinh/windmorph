---
'@windmorph/react': patch
---
Added: `TooltipProvider` sets `openDelay` and `closeDelay` once for every tooltip below it, the app's own `TooltipTrigger`s and transient `RichTooltipTrigger`s and the tooltips the components show themselves (icon buttons, FABs, the pickers, Windmorph Pro's). A trigger's own value wins; without a provider nothing changes. A pointer leaving a tooltip or its trigger now waits at least 100ms, whatever `closeDelay` says (0 is read as 100), so the pointer can move onto the tooltip and keep it open (WCAG 1.4.13); Escape and focus leaving still close at once. A touch long press keeps its 1.5s after the finger lifts, whatever `closeDelay` says.
