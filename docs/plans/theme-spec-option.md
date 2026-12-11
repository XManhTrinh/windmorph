# Plan: a colour-spec option for `createTheme` and the CLI

Status: **approved and built on 2026-12-11** (branch `feat/theme-spec-option`)

## Goal

`createTheme` always builds its schemes with M3's 2025 colour spec (`scheme.ts` passes `'2025'` to every scheme). A colour audit on 2026-12-11 found that Google's published baseline tokens (Material Web v0.192 and material-components-android's `tokens.xml`) use the earlier mapping, so a theme that should look like Google's own surfaces does not:

| | 2025 spec (today) | Earlier mapping (Google's baseline tokens) |
|---|---|---|
| Dark backgrounds | tones 4, 6, 9, 12, 15 | tones 6, 10, 12, 17, 22 |
| A menu against a card (dark) | 1.07:1 | 1.14:1 |
| A dialog against dimmed cards (dark) | 1.08:1 | 1.27:1 |
| Containers | vivid mid-tones | paler containers with darker text |

These figures come from the audit (corrected 2026-12-11: the earlier "three containers the same in light and dark" and the container-text ratios were dropped, they came partly from the reporting app's own theme inputs); they are **not yet re-measured** here (step 1 of the build).

Wanted: `spec: '2021' | '2025'` on `createTheme` and the CLI, defaulting to today's (`'2025'`), so nothing changes for anyone who doesn't ask.

## Decisions

| # | Decision | Value |
|---|---|---|
| 1 | Option name and values | `spec?: '2021' | '2025'`, default `'2025'`. Named after `material-color-utilities`' `DynamicScheme.specVersion`, which already takes the value, so there is nothing to translate |
| 2 | Where it threads | `ThemeSeed` (tokens/color) gets `spec?`; `createScheme` / `variantScheme` pass it to the scheme constructors instead of the literal `'2025'`; palette overrides and the custom-colour error scheme already carry `scheme.specVersion`, so they follow it |
| 3 | Default and built-ins | Unchanged. The six built-in themes stay on 2025; their generated CSS must be byte-for-byte identical (a test compares against the current output, as `create-theme-palettes` did) |
| 4 | Roles | `roleColor` throws when a role is undefined "by the 2025 spec". Whether every Windmorph role exists under 2021 is **unverified**; step 1 finds out. If some are missing, they fall back to the 2025 value for that role, written in the plan's result, not silently |
| 5 | Custom colours | success and warning keep taking M3's error tone rules, under whichever spec the theme has |
| 6 | Contrast levels | Standard, medium and high keep working under 2021 (the library supports its contrast levels for both specs); checked in step 1 |
| 7 | `ThemeDefinition` | Records `spec` beside `variant`, so a theme definition says what it was built with |
| 8 | CLI | `--spec <2021|2025>` (default 2025); the header comment of the CSS names the spec when it isn't the default; unknown value fails with the usage text, like `--variant` |
| 9 | Docs | Theme page: what the two specs change (the table above, once measured), when to pick 2021 (matching Google's published tokens, higher container text contrast), and that mixing themes of both specs in one app is fine because each theme carries its own CSS |

## API

```ts
// Surfaces and container text as in Google's published baseline tokens.
createTheme({ name: 'acme', seed: '#6750A4', spec: '2021' });
```

```sh
npx @windmorph/react theme --seed "#6750A4" --name acme --spec 2021
```

## Build steps

1. **Measure first.** Generate the baseline seed (`#6750A4`) under both specs and compare with Material Web v0.192's and `tokens.xml`'s values: every role, light and dark, three contrast levels. The result decides decision 4 and fixes the table above with real numbers. A spec-2021 theme that does not match Google's tokens means the claim in the request is wrong, and the plan changes.
2. Thread `spec` through `ThemeSeed`, `scheme.ts`, `css.ts`, `createTheme`, `ThemeDefinition`; the CLI flag and usage text.
3. Tests that can fail: built-ins unchanged byte for byte; `spec: '2021'` equals Google's baseline hex values for the seed in step 1; default equals `'2025'`; a custom-colour theme and a `palettes` theme under 2021; CLI parsing (default, valid, invalid); `ThemeDefinition.spec`.
4. Docs page and TSDoc; changeset (minor: new option).
5. Checks: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm check:traces`, and a docs-site build (the theme page). No Playwright baseline changes expected, since nothing visible changes by default.

## Decisions taken

- The label is `'2021'`, `material-color-utilities`' own name for the mapping.
- A theme on 2021 is documented only, not added to the docs site's theme switcher.
- Pro reads colours through roles, so it needs no change.

## Result of step 1 (measured 2026-12-11, baseline seed `#6750A4`, tonal-spot)

- All 56 non-custom roles exist under both specs; nothing falls back to 2025.
- The 2021 dark surfaces match Google's published baseline surfaces: `surface` `#141218`, `surface-container-lowest` `#0f0d13`, `surface-container-low` `#1d1b20`, `on-surface` `#e6e0e9`. Under 2025 they are `#0f0d12`, `#000000` and `#141218`.
- Not every value equals Google's tokens: the 2021 mapping run on the seed gives `primary` `#65558f`, where the baseline tokens' hand-tuned palette gives `#6750a4`. The option moves the tone mapping (surfaces, containers), not the palette.
- In light, `primary-container` is `#e9ddff` under 2021 and `#d4c3fd` under 2025 (paler, with darker text on it).

## Not in scope

- Changing the default spec, or any built-in theme.
- The 2026 spec, if the library adds it.
- Fixing Pro or core components that depend on a tone mapping (none known).
