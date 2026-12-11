---
'@windmorph/react': minor
---

Added: `createTheme` and the CLI take a colour `spec`: `'2025'` (the default, and every built-in theme's, unchanged) or `'2021'`, the earlier M3 mapping that Google's published baseline tokens use (Material Web, Android's `tokens.xml`). With `'2021'` the dark surfaces sit at tones 6, 10, 12, 17 and 22 instead of 4, 6, 9, 12 and 15, so a menu stands further off a card, and the containers are paler. In the CLI: `--spec 2021`. `ThemeDefinition` records the `spec`, and `ColorSpec`, `COLOR_SPECS` and `DEFAULT_COLOR_SPEC` are exported. Each theme carries its own CSS, so themes of both specs can share an app.
