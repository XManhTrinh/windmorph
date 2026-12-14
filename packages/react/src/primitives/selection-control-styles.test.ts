import { describe, expect, it } from 'vitest';
import { selectionControlStyles } from './selection-control-styles';

// The label's padding keeps 8px to the row's far edge and a gap to the control: 8px beside a
// checkbox's or radio's 40px control (its focus ring ends 5px past it), 12px beside a switch's
// track.
describe('selectionControlStyles label spacing', () => {
  const label = (kind: 'circle' | 'track', controlPlacement?: 'start' | 'end') =>
    selectionControlStyles({ kind, controlPlacement }).label().split(' ');

  it('pads a checkbox or radio label 8px on both sides, clear of the control’s focus ring', () => {
    expect(label('circle')).toEqual(expect.arrayContaining(['ps-[8px]', 'pe-[8px]']));
    expect(label('circle', 'end')).toEqual(
      expect.arrayContaining(['ps-[8px]', 'pe-[8px]', 'flex-1']),
    );
  });

  it('keeps 12px from a switch and 8px from the far edge, mirrored at the end', () => {
    expect(label('track')).toEqual(expect.arrayContaining(['ps-[12px]', 'pe-[8px]']));
    expect(label('track', 'end')).toEqual(
      expect.arrayContaining(['ps-[8px]', 'pe-[12px]', 'flex-1']),
    );
  });
});
