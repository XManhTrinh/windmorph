// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  collectClasses,
  nonLiteralClasses,
  uncompiledClasses,
} from '../../../test/tailwind-classes';
import { dialogStyles } from './dialog-styles';

describe('dialogStyles', () => {
  const placements = ['center', 'top', 'bottom', 'start', 'end'] as const;
  const classes = collectClasses(
    [false, true].flatMap((flag) =>
      (['never', 'always', 'compact'] as const).flatMap((fullScreen) =>
        placements.flatMap((placement) =>
          Object.values(
            dialogStyles({
              hasIcon: flag,
              fullScreen,
              placement,
              bottomBar: flag,
              divider: flag,
              dividers: flag,
              origin: flag,
              instant: flag,
              transition: flag ? 'scale' : 'reveal',
            }),
          ).map((slot) => slot()),
        ),
      ),
    ),
  );

  it('writes every class literally so Tailwind can find it', async () => {
    expect(
      await nonLiteralClasses(new URL('./dialog-styles.ts', import.meta.url), classes),
    ).toEqual([]);
  });

  it('only uses classes that Tailwind and the M3 stylesheet generate', async () => {
    expect(await uncompiledClasses(classes)).toEqual([]);
  });

  // The content's inline padding is the scroller's own (2026-12-05), so a touch target
  // reaching past the content never scrolls the dialog sideways.
  describe('the content pads its own sides', () => {
    const content = (props: Parameters<typeof dialogStyles>[0]) =>
      dialogStyles(props).content().split(' ');

    it("a basic dialog: the panel's 24px inside the scroller, an app's width the text's", () => {
      expect(content({ fullScreen: 'never' })).toEqual(
        expect.arrayContaining([
          '-mx-(--m3-dialog-content-inset)',
          'box-content',
          'px-(--m3-dialog-content-inset)',
          'overflow-y-auto',
        ]),
      );
      expect(dialogStyles().panel().split(' ')).toEqual(
        expect.arrayContaining(['p-[24px]', '[--m3-dialog-content-inset:24px]']),
      );
    });

    it("leaves the panel's padding when an app pads the panel's or the content's sides", () => {
      expect(dialogStyles().panel({ ownPadding: true }).split(' ')).toContain(
        '[--m3-dialog-content-inset:0px]',
      );
      expect(dialogStyles().panel({ ownPadding: true }).split(' ')).not.toContain(
        '[--m3-dialog-content-inset:24px]',
      );
      const padded = dialogStyles().content({ ownPadding: true, class: 'w-full px-4' }).split(' ');
      expect(padded).toEqual(expect.arrayContaining(['w-full', 'px-4']));
      for (const name of [
        '-mx-(--m3-dialog-content-inset)',
        'box-content',
        'px-(--m3-dialog-content-inset)',
      ]) {
        expect(padded).not.toContain(name);
      }
    });

    it("draws its focus ring inside, at the panel's sides", () => {
      expect(content({ fullScreen: 'never' })).toContain('focus-ring-inset');
      expect(content({ fullScreen: 'never' })).not.toContain('focus-ring');
    });

    it('full screen keeps its own padding and box', () => {
      const classes = content({ fullScreen: 'always' });
      expect(classes).toEqual(expect.arrayContaining(['mx-0', 'box-border', 'px-[24px]']));
      expect(classes).not.toContain('-mx-(--m3-dialog-content-inset)');
      expect(classes).not.toContain('box-content');
      expect(content({ fullScreen: 'compact' })).toEqual(
        expect.arrayContaining([
          '-mx-(--m3-dialog-content-inset)',
          'box-content',
          'max-medium:mx-0',
          'max-medium:box-border',
          'max-medium:px-[24px]',
        ]),
      );
    });

    it('dividers keep their border box', () => {
      const classes = content({ fullScreen: 'never', dividers: true });
      expect(classes).toEqual(expect.arrayContaining(['-mx-[24px]', 'box-border', 'px-[24px]']));
      expect(classes).not.toContain('box-content');
      expect(content({ fullScreen: 'compact', dividers: true })).toContain('medium:box-border');
    });
  });
});
