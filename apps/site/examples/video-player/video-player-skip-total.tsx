'use client';
import { VideoPlayer } from '@windmorph/react-pro';
/**
 * `skipMark="scrubber"`: a skip by key grows the scrubber's handle into a pill holding the
 * running total. Press L or Right a few times with focus in the player, then J or Left: the
 * total goes −5, 0, +5 as the keys change direction, and goes 1.5 seconds after the last press.
 * At either end only the time really moved counts.
 */
export function VideoPlayerSkipTotal() {
  return (
    <VideoPlayer
      aria-label="A tour of the components"
      source="/media/bento/bento-dark.mp4"
      poster={{ src: '/media/bento/bento-dark.jpg' }}
      width={1152}
      height={720}
      duration={18}
      skipMark="scrubber"
      className="aspect-[1152/720] w-full max-w-xl rounded-corner-large"
    />
  );
}
