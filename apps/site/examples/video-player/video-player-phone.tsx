'use client';
import { VideoPlayer, VideoPlayerControl, VideoPlayerSettings } from '@windmorph/react-pro';
import { useState } from 'react';
import { InfoIcon } from '../../components/icons';

/**
 * A phone's layout, as phone video apps have it. `layout` places the controls by the player's
 * own width: under `compactBelow` (30rem) the `compact` placement puts Autoplay, Captions,
 * Settings and your own Info button in a top bar, Previous, Play and Next in the middle, and the
 * time and Full screen at the foot. This player is never wider than a phone (`max-w-[360px]`), so
 * it always shows that placement; one of 30rem or more has everything at the foot, as with
 * nothing set.
 */
export function VideoPlayerPhone() {
  const [autoplay, setAutoplay] = useState(true);
  const [info, setInfo] = useState(0);
  return (
    <div className="flex w-full flex-col gap-2">
      <VideoPlayer
        aria-label="A tour of the components"
        source="/media/bento/bento-dark.mp4"
        poster={{ src: '/media/bento/bento-dark.jpg' }}
        width={1152}
        height={720}
        duration={18}
        captions={[{ lang: 'en', src: '/media/captions/tour-en.vtt' }]}
        onPrevious={() => undefined}
        onNext={() => undefined}
        autoplayNext={autoplay}
        onAutoplayNextChange={setAutoplay}
        settings={<VideoPlayerSettings />}
        controls={{
          info: (
            <VideoPlayerControl
              label="About this video"
              icon={<InfoIcon />}
              onPress={() => setInfo((count) => count + 1)}
            />
          ),
        }}
        layout={{
          compactBelow: 30,
          compact: {
            top: { end: [['info', 'autoplay', 'captions', 'settings']] },
            middle: [['previous'], ['playPause'], ['next']],
            foot: { start: [['time']], end: [['fullScreen']] },
          },
        }}
        className="aspect-[1152/720] w-full max-w-[360px] rounded-corner-large"
      />
      <p className="text-body-medium text-on-surface-variant">
        About this video pressed {info} {info === 1 ? 'time' : 'times'}.
      </p>
    </div>
  );
}
