'use client';
import { VideoPlayer, VideoPlayerControl, VideoPlayerSettings } from '@windmorph/react-pro';
import { useState } from 'react';
import { ShareIcon } from '../../components/icons';

/**
 * Which controls share a container, and in what order: each inner list of `layout` is one
 * see-through container. Here Play stands alone, then Previous and Next together, the volume
 * and the time; at the end Captions, your own Share, Settings and Full screen share one. A group
 * whose controls have all folded into Settings (a narrow player) leaves no empty container.
 */
export function VideoPlayerGroups() {
  const [shared, setShared] = useState(0);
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
        settings={<VideoPlayerSettings />}
        controls={{
          share: (
            <VideoPlayerControl
              label="Share"
              icon={<ShareIcon />}
              onPress={() => setShared((count) => count + 1)}
            />
          ),
        }}
        layout={{
          wide: {
            foot: {
              start: [['playPause'], ['previous', 'next'], ['volume'], ['time']],
              end: [['captions', 'share', 'settings', 'fullScreen']],
            },
          },
        }}
        className="aspect-[1152/720] w-full max-w-xl rounded-corner-large"
      />
      <p className="text-body-medium text-on-surface-variant">
        Share pressed {shared} {shared === 1 ? 'time' : 'times'}.
      </p>
    </div>
  );
}
