'use client';

import {
  VideoPlayerControl,
  VideoPlayerControlGroup,
  VideoPlayerControls,
  VideoPlayerCorner,
  VideoPlayerFrame,
  VideoPlayerFullScreen,
  VideoPlayerMiddle,
  VideoPlayerPicture,
  VideoPlayerPlay,
  VideoPlayerRoot,
  VideoPlayerScrubber,
  VideoPlayerVolume,
} from '@windmorph/react-pro';
import { useRef, useState } from 'react';
import { FavoriteFilledIcon, FavoriteIcon } from '../../components/icons';

const SHORTS = [
  { id: 'dark', title: 'After dark', video: 'bento-dark.mp4', picture: 'bento-dark.jpg' },
  { id: 'light', title: 'In the morning', video: 'bento-light.mp4', picture: 'bento-light.jpg' },
  { id: 'again', title: 'And round again', video: 'bento-dark.webm', picture: 'bento-dark.jpg' },
];

/**
 * Short vertical videos in a list that swipes. The list is yours, a scroll container that snaps;
 * the player's part is `inView="play"`, no file for those far off (`source={null}`) and the
 * length alone for the next. A tap plays and pauses, two like it, holding the picture plays it
 * faster, and the line on the player's edge is a scrubber the video follows. `keys` leaves Up and
 * Down to the list, which takes the focus along to the video that comes.
 */
export function VideoPlayerPartsShorts() {
  const [active, setActive] = useState(0);
  const [liked, setLiked] = useState<readonly string[]>([]);
  const frames = useRef<(HTMLDivElement | null)[]>([]);
  return (
    <div
      role="group"
      aria-label="Short videos"
      className="h-[480px] w-[270px] max-w-full snap-y snap-mandatory overflow-y-auto rounded-corner-extra-large"
      onScroll={({ currentTarget }) => {
        const next = Math.round(currentTarget.scrollTop / currentTarget.clientHeight);
        if (next === active) return;
        setActive(next);
        // The keys go on with the list: a video out of sight takes none.
        if (currentTarget.contains(document.activeElement))
          frames.current[next]?.focus({ preventScroll: true });
      }}
    >
      {SHORTS.map(({ id, title, video, picture }, index) => (
        <VideoPlayerRoot
          key={id}
          aria-label={title}
          source={Math.abs(index - active) > 1 ? null : `/media/bento/${video}`}
          preload="metadata"
          duration={18}
          loop
          inView="play"
          controlsWhilePaused={false}
          holdMark="top"
          keys={['playPause', 'seek', 'mute', 'fullScreen']}
          className="h-full w-full snap-start snap-always"
        >
          <VideoPlayerFrame
            ref={(node) => {
              frames.current[index] = node;
            }}
            className="size-full"
          >
            <VideoPlayerPicture
              poster={{ src: `/media/bento/${picture}` }}
              fit="cover"
              tap="playPause"
              doubleTap={() => setLiked((before) => [...new Set([...before, id])])}
            />
            <VideoPlayerMiddle mark="stay" />
            <VideoPlayerControls place="top" alwaysShown="touch">
              <VideoPlayerPlay />
              <VideoPlayerVolume />
              <VideoPlayerControlGroup side="end">
                <VideoPlayerControl
                  label="Like"
                  toggle
                  icon={<FavoriteIcon />}
                  selectedIcon={<FavoriteFilledIcon />}
                  selected={liked.includes(id)}
                  onSelectedChange={(on) =>
                    setLiked((before) =>
                      on ? [...before, id] : before.filter((other) => other !== id),
                    )
                  }
                />
                <VideoPlayerFullScreen />
              </VideoPlayerControlGroup>
            </VideoPlayerControls>
            <VideoPlayerCorner place="bottom-start">
              <span className="wm-on-media-container rounded-full px-3 py-1 text-label-large">
                {title}
              </span>
            </VideoPlayerCorner>
            <VideoPlayerScrubber placement="edge" step={1} seekWhileDragging />
          </VideoPlayerFrame>
        </VideoPlayerRoot>
      ))}
    </div>
  );
}
