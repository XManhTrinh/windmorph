'use client';

import { Button } from '@windmorph/react';
import {
  VideoPlayer,
  VideoPlayerCountdown,
  VideoPlayerSettings,
  VideoPlayerSkip,
  type VideoPlayerHandle,
} from '@windmorph/react-pro';
import { useRef, useState } from 'react';

const ADVERTISEMENTS = [
  {
    id: 'themes',
    title: 'Six themes, light and dark',
    action: 'See the themes',
    source: '/media/bento/bento-light.mp4',
    poster: '/media/bento/bento-light.jpg',
  },
  {
    id: 'motion',
    title: 'Motion that answers a press',
    action: 'See it move',
    source: '/media/bento/bento-dark.webm',
    poster: '/media/bento/bento-dark.jpg',
  },
];

/** Eight seconds into the film; with no `end`, a seek past it comes into it too. */
const BREAK = [{ id: 'break', start: 8 }];

const SIZE = 'aspect-[1152/720] w-full max-w-2xl rounded-corner-large';

/** What is on the screen: the film, an advertisement, or the card after it. */
type Screen = { show: 'film' } | { show: 'advertisement' | 'card'; index: number };

/**
 * A film with a break of two advertisements, in one player: `sourceKey` says that another video
 * plays, so the sound, full screen and the focus stay. Each advertisement can be skipped after
 * five seconds, is followed by a card whose timer waits while someone is on it, and one that
 * fails goes on to the next.
 * Then the film comes back where it was, at the speed the person had chosen. Your app holds the
 * state; the player has no advertising of its own.
 */
export function VideoPlayerAdvertisement() {
  const player = useRef<VideoPlayerHandle>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [screen, setScreen] = useState<Screen>({ show: 'film' });
  const [filmTime, setFilmTime] = useState(0);
  const [breakPlayed, setBreakPlayed] = useState(false);
  // The film's own, held here all along, so that both come back with it.
  const [speed, setSpeed] = useState(1);
  const [loop, setLoop] = useState(false);
  // Someone is on the card: its timer waits for them.
  const [held, setHeld] = useState(false);

  const startBreak = () => {
    setFilmTime(video.current?.currentTime ?? 0);
    setScreen({ show: 'advertisement', index: 0 });
  };
  const goOn = (index: number) => {
    if (index + 1 < ADVERTISEMENTS.length) {
      setScreen({ show: 'advertisement', index: index + 1 });
      return;
    }
    // Played once: coming back into the stretch would start the break again.
    setBreakPlayed(true);
    setScreen({ show: 'film' });
  };
  const showCard = (index: number) => {
    // A card that blocks the player pauses nothing by itself.
    player.current?.pause();
    setHeld(false);
    setScreen({ show: 'card', index });
  };

  if (screen.show === 'film') {
    return (
      <VideoPlayer
        aria-label="A tour of the components"
        playerRef={player}
        videoRef={video}
        sourceKey="film"
        source="/media/bento/bento-dark.mp4"
        poster={{ src: '/media/bento/bento-dark.jpg' }}
        width={1152}
        height={720}
        duration={18}
        resumeFrom={filmTime}
        resumeNote={false}
        ranges={breakPlayed ? [] : BREAK}
        onRangeChange={(id, active) => {
          if (id === 'break' && active) startBreak();
        }}
        captions={[{ lang: 'en', src: '/media/captions/tour-en.vtt' }]}
        playbackRate={speed}
        onPlaybackRateChange={setSpeed}
        loop={loop}
        onLoopChange={setLoop}
        settings={<VideoPlayerSettings />}
        className={SIZE}
      />
    );
  }

  const { index } = screen;
  const { id, title, action, source, poster } = ADVERTISEMENTS[index]!;
  const card = screen.show === 'card';
  const last = index + 1 === ADVERTISEMENTS.length;
  // In the film's place, so it is the same player. What belongs to the film is left out.
  return (
    <VideoPlayer
      aria-label={`Advertisement: ${title}`}
      playerRef={player}
      videoRef={video}
      sourceKey={id}
      source={source}
      poster={{ src: poster }}
      width={1152}
      height={720}
      duration={18}
      seekable={false}
      playbackRate={1}
      playbackRates={[1]}
      holdPlaybackRate={false}
      loop={false}
      progressLine
      layout={{
        compact: { foot: { end: [['fullScreen']] } },
        wide: { foot: { end: [['fullScreen']] } },
      }}
      onEnded={() => showCard(index)}
      onError={() => goOn(index)}
      bottomStart={
        !card && {
          raised: true,
          content: (
            <span className="rounded-corner-small bg-surface px-2 py-1 text-label-large text-on-surface">
              Advertisement {index + 1} of {ADVERTISEMENTS.length}
            </span>
          ),
        }
      }
      bottomEnd={
        !card && {
          pressable: true,
          raised: true,
          content: <VideoPlayerSkip after={5} onPress={() => showCard(index)} />,
        }
      }
      topStart={
        card && <VideoPlayerCountdown duration={10} paused={held} onEnd={() => goOn(index)} />
      }
      topEnd={
        card && (
          <VideoPlayerSkip onPress={() => goOn(index)}>
            {last ? 'Back to the film' : 'Go on'}
          </VideoPlayerSkip>
        )
      }
      overlay={
        card && {
          blocking: true,
          area: 'frame',
          className: 'grid place-content-center-safe bg-surface-container',
          content: (
            <div
              onPointerEnter={() => setHeld(true)}
              onPointerLeave={() => setHeld(false)}
              // The keyboard's alone: a press leaves the focus here too.
              onFocus={(event) => setHeld(event.target.matches(':focus-visible'))}
              onBlur={() => setHeld(false)}
              className="grid justify-items-center gap-3 p-4"
            >
              <p className="text-center text-title-large text-on-surface">{title}</p>
              <Button data-autofocus="" href="/theming" target="_blank">
                {action}
              </Button>
            </div>
          ),
        }
      }
      className={`${SIZE} [--wm-media-time-slider-played-color:var(--md-sys-color-tertiary-fixed-dim)]`}
    />
  );
}
