import { VideoPlayerFrame, VideoPlayerPicture, VideoPlayerRoot } from '@windmorph/react-pro';

/**
 * The least of a player: a root, a frame and the picture. With no `VideoPlayerPlay` among the
 * parts, the picture is a button of its own that plays and pauses, named and in the tab order,
 * and the keys work as ever.
 */
export function VideoPlayerPartsPicture() {
  return (
    <VideoPlayerRoot
      aria-label="A tour of the components"
      source="/media/bento/bento-dark.mp4"
      width={1152}
      height={720}
      duration={18}
      hasAudio={false}
      loop
      className="w-full max-w-sm"
    >
      <VideoPlayerFrame className="aspect-[1152/720] w-full rounded-corner-large">
        <VideoPlayerPicture poster={{ src: '/media/bento/bento-dark.jpg' }} />
      </VideoPlayerFrame>
    </VideoPlayerRoot>
  );
}
