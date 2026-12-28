'use client';

import { MediaTimeSlider, type Thumbnails } from '@windmorph/react-pro';
import { useState } from 'react';

/** The pictures of the moments. Each is an image of its own here; one image can hold many. */
const PICTURES: Thumbnails = {
  sheets: ['/media/bento/bento-dark.jpg', '/media/bento/bento-light.jpg'],
  tiles: [
    { start: 0, sheet: 0 },
    { start: 90, sheet: 1 },
    { start: 200, sheet: 0 },
  ],
};

/** How loud each stretch of the talk is, from 0 to 1. */
const LOUDNESS = [0.1, 0.3, 0.4, 0.35, 0.6, 0.9, 0.7, 0.5, 0.45, 0.8, 1, 0.6, 0.4, 0.3, 0.2];

/**
 * What the bar can say of the moments: a picture over the time (`preview`), a curve (`graph`) and
 * dots with words (`marks`). They show as the bar is pointed at or dragged, for the eye alone, so
 * the talk's questions are said in the page as well.
 */
export function MediaTimeSliderMoments() {
  const [seconds, setSeconds] = useState(42);
  return (
    <div className="w-full max-w-md pt-40">
      <MediaTimeSlider
        aria-label="Position in the talk"
        duration={300}
        value={seconds}
        onChangeEnd={setSeconds}
        preview={PICTURES}
        graph={LOUDNESS}
        marks={[
          { at: 100, label: 'First question' },
          { at: 205, label: 'Second question' },
        ]}
        labels={{ graphPeak: 'Loudest' }}
      />
      <p className="text-body-medium text-on-surface-variant">Questions at 1:40 and 3:25.</p>
    </div>
  );
}
