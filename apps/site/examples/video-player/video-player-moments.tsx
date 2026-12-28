'use client';

import { VideoPlayer, type Thumbnails } from '@windmorph/react-pro';

/** The pictures of the moments: here each is an image of its own, shown from its `start`. */
const PICTURES: Thumbnails = {
  sheets: ['/media/bento/bento-dark.jpg', '/media/bento/bento-light.jpg'],
  tiles: [
    { start: 0, sheet: 0 },
    { start: 6, sheet: 1 },
    { start: 12, sheet: 0 },
  ],
};

/** How much each stretch of the video is watched again, from 0 to 1. */
const WATCHED = [0.2, 0.3, 0.5, 0.9, 1, 0.7, 0.4, 0.3, 0.2, 0.35, 0.6, 0.4, 0.2, 0.15, 0.1];

/**
 * What the scrubber shows of the moments, as it is pointed at or dragged: a picture over the time
 * (`scrubberPreview`), a curve (`scrubberGraph`) and dots with words (`scrubberMarks`). No picture
 * is asked for before the scrubber is pointed at. `parseThumbnails` turns the common WebVTT list
 * of thumbnails into the form used here.
 */
export function VideoPlayerMoments() {
  return (
    <VideoPlayer
      aria-label="A tour of the components"
      source="/media/bento/bento-dark.mp4"
      poster={{ src: '/media/bento/bento-dark.jpg' }}
      width={1152}
      height={720}
      duration={18}
      chapters={[
        { start: 0, title: 'Themes' },
        { start: 9, title: 'Motion' },
      ]}
      scrubberPreview={PICTURES}
      scrubberGraph={WATCHED}
      scrubberMarks={[{ at: 4.5, label: 'The colours change' }, { at: 14 }]}
      className="aspect-[1152/720] w-full max-w-xl rounded-corner-large"
    />
  );
}
