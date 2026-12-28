'use client';

import { VideoPlayer, VideoPlayerControl, type VideoPlayerCastState } from '@windmorph/react-pro';
import { useEffect, useRef, useState } from 'react';
import { DynamicFeedIcon } from '../../components/icons';

const LENGTH = 18;

/** A pretend casting kit: a clock in the place of a television. Yours tells of a real one. */
function usePretendKit() {
  const [there, setThere] = useState({
    state: 'disconnected' as VideoPlayerCastState['state'],
    playing: false,
    ended: false,
    time: 0,
    duration: 0,
    volume: 0.5,
    muted: false,
  });
  const change = (next: Partial<typeof there>) => setThere((last) => ({ ...last, ...next }));
  const { state, playing } = there;
  useEffect(() => {
    if (state !== 'connected' || !playing) return;
    const clock = setInterval(
      () =>
        setThere((last) => {
          const time = Math.min(LENGTH, last.time + 1);
          return { ...last, time, playing: time < LENGTH, ended: time === LENGTH };
        }),
      1000,
    );
    return () => clearInterval(clock);
  }, [state, playing]);
  return {
    // Each change is given back at once, as with any controlled value.
    castState: {
      ...there,
      device: 'Living room',
      play: () => change({ playing: true, ended: false }),
      pause: () => change({ playing: false }),
      seek: (time) => change({ time, ended: false }),
      setVolume: (volume) => change({ volume }),
      setMuted: (muted) => change({ muted }),
    } satisfies VideoPlayerCastState,
    connect: (time: number) =>
      change({ state: 'connected', playing: true, ended: false, time, duration: LENGTH }),
    letGo: () => change({ state: 'disconnected', playing: false }),
  };
}

/**
 * An app with a casting kit of its own gives `castState`: what the kit says, and its functions.
 * While `state` is `connected` the video here is paused, and the controls, the keys and
 * `playerRef` drive the television. The button is yours, in `controls`. As it lets go, the video
 * here stands where the television was.
 */
export function VideoPlayerCastingKit() {
  const { castState, connect, letGo } = usePretendKit();
  const time = useRef(0);
  return (
    <VideoPlayer
      aria-label="A tour of the components"
      source="/media/bento/bento-dark.mp4"
      poster={{ src: '/media/bento/bento-dark.jpg' }}
      width={1152}
      height={720}
      duration={LENGTH}
      castState={castState}
      onTimeUpdate={(seconds) => {
        time.current = seconds;
      }}
      controls={
        <VideoPlayerControl
          label="Living room television"
          icon={<DynamicFeedIcon />}
          toggle
          selected={castState.state === 'connected'}
          onSelectedChange={(on) => (on ? connect(time.current) : letGo())}
        />
      }
      className="aspect-[1152/720] w-full max-w-xl rounded-corner-large"
    />
  );
}
