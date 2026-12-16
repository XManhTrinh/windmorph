'use client';
import { IconButton } from '@windmorph/react';
import { VideoPlayer, VideoPlayerSettings } from '@windmorph/react-pro';
import { useState } from 'react';
import { CloseIcon } from '../../components/icons';

/**
 * Places for your own pictures, as YouTube has them. `topEnd` holds a pill you show at a moment
 * you choose, also while the controls are hidden: under the top bar's controls while they show,
 * one line, never over the top start corner. `bottomEnd` holds a channel's logo: above the bar
 * while the controls show, down in the corner as they go (at once under reduced motion),
 * see-through at rest (`--wm-video-player-bottom-end-opacity`) and whole while pointed at.
 * When the pill goes while it holds focus, focus moves to Play.
 */
export function VideoPlayerTeaser() {
  const [teaser, setTeaser] = useState(true);
  return (
    <VideoPlayer
      aria-label="A tour of the components"
      source="/media/bento/bento-light.mp4"
      poster={{ src: '/media/bento/bento-light.jpg' }}
      width={1152}
      height={720}
      duration={18}
      settings={<VideoPlayerSettings />}
      layout={{ wide: { top: { end: [['settings']] } } }}
      topEnd={
        teaser ? (
          <div className="wm-on-media-container flex max-w-full items-center gap-2 rounded-full py-1 ps-1 pe-1 text-label-large text-[color:var(--_wm-on-media-content-color)]">
            <img
              alt=""
              src="/media/bento/bento-dark.jpg"
              className="size-8 shrink-0 rounded-full object-cover"
            />
            <span className="min-w-0 truncate">Up next: Theming in five minutes</span>
            <IconButton
              variant="standard"
              size="xs"
              aria-label="Close"
              icon={<CloseIcon />}
              onPress={() => setTeaser(false)}
            />
          </div>
        ) : undefined
      }
      bottomEnd={
        <img
          alt="Windmorph"
          src="/media/bento/bento-dark.jpg"
          className="size-10 rounded-full object-cover"
        />
      }
      className="aspect-[1152/720] w-full max-w-xl rounded-corner-large"
    />
  );
}
