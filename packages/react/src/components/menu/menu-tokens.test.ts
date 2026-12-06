import { describe, expect, it } from 'vitest';
import { menuTokenSet } from './menu-tokens';

const role = (name: string) => `var(--md-sys-color-${name})`;

/*
 * The menu's colours are M3's own: Compose's `StandardMenuTokens` and `VibrantMenuTokens`
 * (androidx `compose/material3/tokens`, token version 24.1.2, read 2026-12-06). In dark mode
 * the 2025 colour spec makes `tertiary` and `tertiary-container` close tones, so a vibrant
 * menu's selected fill is about 1.15:1 against the menu; that is M3's, not a slip here
 * (docs/architecture.md, §9 Menu, "Selected fill against the menu"), and the selection's
 * check, label colour and corners carry it.
 */
describe('menu colour tokens', () => {
  it("are Compose's standard menu tokens", () => {
    const standard = menuTokenSet.scopes?.variant?.standard;
    expect(standard?.tokens?.['container-color']?.value).toBe(role('surface-container-low'));
    expect(standard?.tokens?.['menu-item-selected-container-color']?.value).toBe(
      role('tertiary-container'),
    );
    expect(standard?.tokens?.['menu-item-selected-label-text-color']?.value).toBe(
      role('on-tertiary-container'),
    );
  });

  it("are Compose's vibrant menu tokens, the selected fill tertiary on tertiary-container", () => {
    expect(menuTokenSet.scopes?.variant?.vibrant?.fixed).toEqual({
      'container-color': role('tertiary-container'),
      'menu-item-label-text-color': role('on-tertiary-container'),
      'menu-item-leading-icon-color': role('on-tertiary-container'),
      'menu-item-trailing-icon-color': role('on-tertiary-container'),
      'menu-item-selected-container-color': role('tertiary'),
      'menu-item-selected-label-text-color': role('on-tertiary'),
    });
  });
});
