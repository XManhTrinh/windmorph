'use client';

import {
  VideoPlayer,
  VideoPlayerControl,
  VideoPlayerSettings,
  type VideoPlayerHandle,
} from '@windmorph/react-pro';
import { useRef, useState } from 'react';
import { DynamicFeedIcon } from '../../components/icons';

const EPISODES = [
  { id: 'themes', title: 'Themes', video: 'bento-dark.mp4', picture: 'bento-dark.jpg' },
  { id: 'motion', title: 'Motion', video: 'bento-light.mp4', picture: 'bento-light.jpg' },
  { id: 'shapes', title: 'Shapes', video: 'bento-dark.webm', picture: 'bento-dark.jpg' },
  { id: 'colour', title: 'Colour', video: 'bento-light.mp4', picture: 'bento-light.jpg' },
];

/** What a card over Previous or Next shows. It is only to look at. */
const card = ({ title, picture }: (typeof EPISODES)[number]) => (
  <span className="block w-40 text-start">
    <img
      alt=""
      src={`/media/bento/${picture}`}
      className="mb-2 aspect-video w-full rounded-corner-small object-cover"
    />
    <span className="block truncate text-title-small">{title}</span>
  </span>
);

/**
 * Episodes in one player. `panel` is a panel over the picture, in full screen too, that a
 * `VideoPlayerControl` with `panel` opens; the video plays on under it. Each episode has a
 * `sourceKey` of its own, so the sound, full screen and the focus stay from one to the next, and
 * `nextPreview` shows what comes over Next. `mediaInfo` is what a locked phone shows.
 */
export function VideoPlayerEpisodes() {
  const player = useRef<VideoPlayerHandle>(null);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const episode = EPISODES[index]!;
  const previous = EPISODES[index - 1];
  const next = EPISODES[index + 1];
  const choose = (chosen: number) => {
    setIndex(chosen);
    setOpen(false);
    // So that a choice plays after a pause too.
    player.current?.play();
  };
  return (
    <VideoPlayer
      aria-label={episode.title}
      playerRef={player}
      sourceKey={episode.id}
      source={`/media/bento/${episode.video}`}
      poster={{ src: `/media/bento/${episode.picture}` }}
      width={1152}
      height={720}
      duration={18}
      mediaInfo={{
        title: episode.title,
        artist: 'Windmorph',
        artwork: [{ src: `/media/bento/${episode.picture}`, sizes: '1152x720' }],
      }}
      {...(previous && {
        onPrevious: () => setIndex(index - 1),
        previousPreview: card(previous),
      })}
      {...(next && { onNext: () => setIndex(index + 1), nextPreview: card(next) })}
      settings={<VideoPlayerSettings />}
      controls={
        <VideoPlayerControl label="Episodes" shortcut="E" icon={<DynamicFeedIcon />} panel />
      }
      panel={{
        title: 'Episodes',
        open,
        onOpenChange: setOpen,
        content: (
          <ul className="grid grid-cols-2 gap-3 @min-[36rem]/panel:grid-cols-4">
            {EPISODES.map(({ id, title, picture }, at) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => choose(at)}
                  aria-current={at === index || undefined}
                  data-autofocus={at === index ? '' : undefined}
                  className="flex w-full cursor-pointer flex-col gap-1 rounded-corner-small pb-1 text-start outline-offset-2 focus-visible:outline-[3px] focus-visible:outline-current"
                >
                  <img
                    alt=""
                    src={`/media/bento/${picture}`}
                    className="aspect-video w-full rounded-corner-small object-cover"
                  />
                  <span className="px-1 text-label-large">{title}</span>
                  <span className="px-1 text-body-small">
                    {at === index ? 'Playing now' : '18 seconds'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ),
      }}
      className="aspect-[1152/720] w-full max-w-2xl rounded-corner-large"
    />
  );
}
