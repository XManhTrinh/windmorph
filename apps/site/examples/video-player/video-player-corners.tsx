'use client';

import { IconButton } from '@windmorph/react';
import { VideoPlayer, VideoPlayerSettings, useVideoPlayerState } from '@windmorph/react-pro';
import { useState } from 'react';
import { FavoriteFilledIcon, FavoriteIcon, ShareIcon } from '../../components/icons';

/** The film's title, longer in full screen, where the page's own can't be seen. */
function Title() {
  const fullScreen = useVideoPlayerState((player) => player.fullScreen);
  return (
    <div className="min-w-0 text-on-surface">
      <p className="truncate text-title-medium">A tour of the components</p>
      {fullScreen && <p className="truncate text-body-medium">Every theme, in light and dark</p>}
    </div>
  );
}

/**
 * A corner takes what stands there, or an object with it as `content`. `topStart` with `hides`
 * comes and goes with the controls, on a dark shade of its own, so its words are read over any
 * picture. `bottomStart` holds a row of actions: only the buttons take presses, and the picture
 * between them still plays and pauses. `bottomEnd` holds the logo.
 */
export function VideoPlayerCorners() {
  const [liked, setLiked] = useState(false);
  const [shared, setShared] = useState(0);
  return (
    <div className="flex w-full flex-col gap-2">
      <VideoPlayer
        aria-label="A tour of the components"
        source="/media/bento/bento-light.mp4"
        poster={{ src: '/media/bento/bento-light.jpg' }}
        width={1152}
        height={720}
        duration={18}
        settings={<VideoPlayerSettings />}
        topStart={{ content: <Title />, hides: true }}
        bottomStart={{
          hides: true,
          content: (
            <div className="wm-on-media-container flex gap-1 rounded-full p-1">
              <IconButton
                toggle
                size="xs"
                aria-label="Like"
                icon={<FavoriteIcon />}
                selectedIcon={<FavoriteFilledIcon />}
                selected={liked}
                onSelectedChange={setLiked}
              />
              <IconButton
                size="xs"
                aria-label="Share"
                icon={<ShareIcon />}
                onPress={() => setShared((count) => count + 1)}
              />
            </div>
          ),
        }}
        bottomEnd={
          <img
            alt="Windmorph"
            src="/media/bento/bento-dark.jpg"
            className="size-10 rounded-full object-cover"
          />
        }
        className="aspect-[1152/720] w-full max-w-xl rounded-corner-large"
      />
      <p className="text-body-medium text-on-surface-variant">
        {liked ? 'Liked' : 'Not liked'}; shared {shared} {shared === 1 ? 'time' : 'times'}.
      </p>
    </div>
  );
}
