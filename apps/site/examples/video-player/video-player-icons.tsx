'use client';

import { VideoPlayer } from '@windmorph/react-pro';

/** The two halves of Play, Pause and Stop, as shapes that run into each other. */
const PLAY = ['28% 16%,54% 32%,54% 68%,28% 84%', '53% 31.4%,82% 50%,82% 50%,53% 68.6%'];
const PAUSE = ['24% 18%,43% 18%,43% 82%,24% 82%', '57% 18%,76% 18%,76% 82%,57% 82%'];
const STOP = ['20% 20%,51% 20%,51% 80%,20% 80%', '50% 20%,80% 20%,80% 80%,50% 80%'];

/**
 * Icons and colours of your own. Each entry of `icons` is a drawing, or a function of the
 * control's state: what the function gives stays in the page as the state changes, so it can run
 * from one shape to the next. `replay: 'playPause'` draws Replay with the same function, told
 * `ended`. Keep it still when it is told `reducedMotion`. The scrubber's colour and sizes are
 * variables on the player.
 */
export function VideoPlayerIcons() {
  return (
    <VideoPlayer
      aria-label="A tour of the components"
      source="/media/bento/bento-dark.mp4"
      poster={{ src: '/media/bento/bento-dark.jpg' }}
      width={1152}
      height={720}
      duration={18}
      icons={{
        playPause: ({ playing, ended, reducedMotion }) => (
          <span className="grid size-full">
            {(ended ? STOP : playing ? PAUSE : PLAY).map((shape, index) => (
              <span
                key={index}
                style={{ clipPath: `polygon(${shape})` }}
                className={`bg-current [grid-area:1/1] ${
                  reducedMotion ? '' : 'transition-[clip-path] duration-300'
                }`}
              />
            ))}
          </span>
        ),
        replay: 'playPause',
      }}
      className="aspect-[1152/720] w-full max-w-xl rounded-corner-large [--wm-media-time-slider-played-color:var(--md-sys-color-tertiary-fixed-dim)] [--wm-video-player-scrubber-track-height:6px] [--wm-video-player-scrubber-track-height-active:8px]"
    />
  );
}
