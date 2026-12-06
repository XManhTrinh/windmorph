'use client';

import { MediaGrid, type MediaGridItem } from '@windmorph/react-pro';
import { useState } from 'react';
import { SAMPLE_PHOTOS } from '../media-viewer/sample-photos';

/** An address that gives no picture, as a poster whose file is gone or whose host is down. */
const NO_PICTURE = 'data:image/png;base64,AAAA';

const ITEMS: MediaGridItem[] = [
  {
    key: 'tour',
    kind: 'video',
    duration: 18,
    src: '/media/bento/bento-dark.jpg',
    alt: 'A tour of the components',
  },
  SAMPLE_PHOTOS[0]!,
  {
    key: 'talk',
    kind: 'video',
    duration: 3723,
    src: NO_PICTURE,
    alt: 'The whole talk',
  },
  {
    key: 'walk',
    kind: 'video',
    duration: 84,
    src: '/media/bento/bento-light.jpg',
    alt: 'A walk through the light theme',
  },
];

/**
 * Photos and videos in one grid. A video tile (`kind: 'video'`) shows its poster (`src`) with a
 * play mark and, with `duration`, its length; the grid never loads the video. Its name says
 * it's a video and how long it runs ("A walk through the light theme, video, 1 minute, 24
 * seconds", `labels.video`). A video whose poster can't be loaded keeps its square with the
 * play mark alone.
 */
export function MediaGridVideos() {
  const [pressed, setPressed] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <MediaGrid
        items={ITEMS}
        columns={4}
        onAction={(index) => setPressed(ITEMS[index]!.alt)}
        aria-label="Photos and videos"
      />
      <p className="text-body-medium text-on-surface-variant" aria-live="polite">
        {pressed === null ? 'Nothing pressed yet' : `Pressed: ${pressed}`}
      </p>
    </div>
  );
}
