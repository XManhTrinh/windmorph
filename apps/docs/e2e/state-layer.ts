import type { Locator } from '@playwright/test';

/**
 * The opacity a `state-layer` element paints at its centre: its ripple gradient (first colour,
 * once the ripple is full) over its base-layer gradient. M3 allows one state layer at a time,
 * so this is never more than the strongest layer's opacity (2026-12-12).
 */
export function paintedStateLayer(target: Locator): Promise<number> {
  return target.evaluate((el) => {
    const alphas = [
      ...getComputedStyle(el).backgroundImage.matchAll(
        /\/\s*([\d.]+)\)|rgba\(\s*[\d.]+,\s*[\d.]+,\s*[\d.]+,\s*([\d.]+)\)/g,
      ),
    ].map((match) => Number(match[1] ?? match[2]));
    // [ripple, transparent stop, base, base]: the ripple is painted over the base layer.
    return 1 - (1 - alphas[0]!) * (1 - alphas[2]!);
  });
}
