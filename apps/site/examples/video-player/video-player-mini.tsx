'use client';

import { VideoPlayer, VideoPlayerSkip, type VideoPlayerHandle } from '@windmorph/react-pro';
import { useRef, useState } from 'react';

/**
 * A small player that follows the page: press Play and scroll. With `mini="scroll"` a playing
 * video goes to a corner of the window as less than a quarter of the player is left in view, and
 * back to its place at half. It has Play, the captions, a line of how far it is, and buttons back
 * to the page, to the next corner and to close it. A corner of yours shows in it with `inMini`,
 * and the `--wm-video-player-mini-*` variables keep it clear of the app's own bars.
 */
export function VideoPlayerMini() {
  const player = useRef<VideoPlayerHandle>(null);
  const [told, setTold] = useState('in its place');
  const [intro, setIntro] = useState(false);
  return (
    <div className="flex w-full flex-col gap-2">
      <VideoPlayer
        aria-label="A tour of the components"
        source="/media/bento/bento-dark.mp4"
        poster={{ src: '/media/bento/bento-dark.jpg' }}
        width={1152}
        height={720}
        duration={18}
        loop
        captions={[{ lang: 'en', src: '/media/captions/tour-en.vtt' }]}
        playerRef={player}
        mini="scroll"
        onMiniChange={(mini, reason) =>
          setTold(mini ? `small (${reason})` : `in its place (${reason})`)
        }
        ranges={[{ id: 'intro', start: 0, end: 6 }]}
        onRangeChange={(id, active) => setIntro(active)}
        bottomEnd={
          intro && {
            content: (
              <VideoPlayerSkip onPress={() => player.current?.seek(6)}>Skip intro</VideoPlayerSkip>
            ),
            pressable: true,
            raised: true,
            inMini: true,
          }
        }
        className="aspect-[1152/720] w-full max-w-xl rounded-corner-large [--wm-video-player-mini-inset-bottom:calc(96px+env(safe-area-inset-bottom,0px))]"
      />
      <p className="text-body-medium text-on-surface-variant">The player is {told}.</p>
    </div>
  );
}
