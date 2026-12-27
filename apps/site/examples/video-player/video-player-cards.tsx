'use client';

import { Button } from '@windmorph/react';
import { VideoPlayer, VideoPlayerSkip, type VideoPlayerHandle } from '@windmorph/react-pro';
import { useRef, useState } from 'react';

/** The intro, and the last five seconds: a time below 0 counts from the end. */
const RANGES = [
  { id: 'intro', start: 0, end: 5 },
  { id: 'credits', start: -5 },
];

/**
 * Skip intro, and cards towards the end. `ranges` names stretches of the video, and
 * `onRangeChange` says as it comes into one and leaves it. The cards are an `overlay` without
 * `blocking`: the video goes on, only the buttons take presses, and the picture between them
 * still plays and pauses. It fades in and out as you give it and take it away.
 */
export function VideoPlayerCards() {
  const player = useRef<VideoPlayerHandle>(null);
  const [range, setRange] = useState<string | null>(null);
  const [chosen, setChosen] = useState('nothing yet');
  return (
    <div className="flex w-full flex-col gap-2">
      <VideoPlayer
        aria-label="A tour of the components"
        playerRef={player}
        source="/media/bento/bento-dark.mp4"
        poster={{ src: '/media/bento/bento-dark.jpg' }}
        width={1152}
        height={720}
        duration={18}
        ranges={RANGES}
        onRangeChange={(id, active) => setRange(active ? id : null)}
        bottomEnd={
          range === 'intro' && {
            pressable: true,
            raised: true,
            content: (
              <VideoPlayerSkip onPress={() => player.current?.seek(5)}>Skip intro</VideoPlayerSkip>
            ),
          }
        }
        overlay={
          range === 'credits' && {
            className: 'flex flex-wrap content-center justify-center gap-3 p-3',
            content: ['Theming in five minutes', 'Layouts for every window'].map((title) => (
              <div
                key={title}
                className="flex w-2/5 flex-col items-start gap-2 rounded-corner-medium bg-surface-container p-3 text-on-surface"
              >
                <p className="text-title-small">{title}</p>
                <Button size="xs" aria-label={`Watch ${title}`} onPress={() => setChosen(title)}>
                  Watch
                </Button>
              </div>
            )),
          }
        }
        className="aspect-[1152/720] w-full max-w-xl rounded-corner-large"
      />
      <p className="text-body-medium text-on-surface-variant">Chosen: {chosen}.</p>
    </div>
  );
}
