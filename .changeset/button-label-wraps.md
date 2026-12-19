---
'@windmorph/react': patch
---
Fixed: A `Button` label too long for its button wraps between words and the button grows taller, so it never crosses the container's edge, such as a full-width button in a narrow column with the text at 200% (WCAG 2.2, 1.4.4). M, L and XL buttons have a minimum height (56, 96, 136px) instead of a fixed one; a label that fits stays on one line at the usual height, and a squeezed button in a group never wraps.
