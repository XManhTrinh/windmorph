'use client';

import { Button } from '@windmorph/react';
import {
  VideoPlayerControls,
  VideoPlayerFrame,
  VideoPlayerFullScreen,
  VideoPlayerMiddle,
  VideoPlayerPicture,
  VideoPlayerPlay,
  VideoPlayerRoot,
  VideoPlayerScrubber,
  VideoPlayerTime,
  useVideoPlayerState,
} from '@windmorph/react-pro';

const CHAPTERS = [
  { start: 0, title: 'Themes' },
  { start: 6, title: 'Motion' },
  { start: 12, title: 'Your own' },
];

/** The chapters beside the picture. It draws again as the chapter changes, not with the time. */
function Chapters() {
  const current = useVideoPlayerState((player) => player.chapter?.title);
  const seek = useVideoPlayerState((player) => player.seek);
  return (
    <ul aria-label="Chapters" className="flex flex-wrap gap-2">
      {CHAPTERS.map(({ start, title }) => (
        <li key={title}>
          <Button
            size="xs"
            variant={title === current ? 'filled' : 'outlined'}
            aria-current={title === current || undefined}
            onPress={() => seek(start)}
          >
            {title}
          </Button>
        </li>
      ))}
    </ul>
  );
}

/**
 * Something of yours beside the picture that shares the player's state: anything in the root can
 * use the hooks, in the frame or out of it. The keys work with focus there too.
 */
export function VideoPlayerPartsChapters() {
  return (
    <VideoPlayerRoot
      aria-label="A tour of the components"
      source="/media/bento/bento-light.mp4"
      width={1152}
      height={720}
      duration={18}
      chapters={CHAPTERS}
      className="flex w-full max-w-xl flex-col gap-3"
    >
      <VideoPlayerFrame className="aspect-[1152/720] w-full rounded-corner-large">
        <VideoPlayerPicture poster={{ src: '/media/bento/bento-light.jpg' }} />
        <VideoPlayerMiddle />
        <VideoPlayerControls place="foot">
          <VideoPlayerScrubber />
          <VideoPlayerPlay />
          <VideoPlayerTime />
          <VideoPlayerFullScreen className="ms-auto" />
        </VideoPlayerControls>
      </VideoPlayerFrame>
      <Chapters />
    </VideoPlayerRoot>
  );
}
