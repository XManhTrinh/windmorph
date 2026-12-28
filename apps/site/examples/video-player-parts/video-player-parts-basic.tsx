import {
  VideoPlayerCaptions,
  VideoPlayerCaptionsButton,
  VideoPlayerControlGroup,
  VideoPlayerControls,
  VideoPlayerCorner,
  VideoPlayerFrame,
  VideoPlayerFullScreen,
  VideoPlayerMiddle,
  VideoPlayerNotes,
  VideoPlayerPicture,
  VideoPlayerPlay,
  VideoPlayerRoot,
  VideoPlayerScrubber,
  VideoPlayerSettingsButton,
  VideoPlayerTime,
  VideoPlayerVolume,
} from '@windmorph/react-pro';

/**
 * A player arranged by you. The root holds the video's state and draws nothing of its own look;
 * the frame is the box that goes full screen, with its size and corners yours. Each part finds
 * its place by what it is, and the order you write them in is the one Tab follows. Here the sound
 * and the settings are in the top bar, and the foot has one group.
 */
export function VideoPlayerPartsBasic() {
  return (
    <VideoPlayerRoot
      aria-label="A tour of the components"
      source="/media/bento/bento-dark.mp4"
      width={1152}
      height={720}
      duration={18}
      captions={[{ lang: 'en', src: '/media/captions/tour-en.vtt' }]}
      className="w-full max-w-xl"
    >
      <VideoPlayerFrame className="aspect-[1152/720] w-full rounded-corner-extra-large">
        <VideoPlayerPicture poster={{ src: '/media/bento/bento-dark.jpg' }} />
        <VideoPlayerControls place="top">
          <VideoPlayerControlGroup side="end">
            <VideoPlayerCaptionsButton />
            <VideoPlayerSettingsButton />
          </VideoPlayerControlGroup>
        </VideoPlayerControls>
        <VideoPlayerNotes />
        <VideoPlayerCorner place="top-start" hides>
          <p className="truncate text-title-medium text-on-surface">A tour of the components</p>
        </VideoPlayerCorner>
        <VideoPlayerMiddle />
        <VideoPlayerControls place="foot">
          <VideoPlayerScrubber />
          <VideoPlayerControlGroup>
            <VideoPlayerPlay />
          </VideoPlayerControlGroup>
          <VideoPlayerVolume />
          <VideoPlayerTime side="center" />
          <VideoPlayerControlGroup side="end">
            <VideoPlayerFullScreen />
          </VideoPlayerControlGroup>
        </VideoPlayerControls>
        <VideoPlayerCaptions />
      </VideoPlayerFrame>
    </VideoPlayerRoot>
  );
}
