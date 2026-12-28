import {
  VideoPlayerAutoplay,
  VideoPlayerCaptions,
  VideoPlayerCaptionsButton,
  VideoPlayerCast,
  VideoPlayerControlGroup,
  VideoPlayerControls,
  VideoPlayerFill,
  VideoPlayerFrame,
  VideoPlayerFullScreen,
  VideoPlayerMiddle,
  VideoPlayerNext,
  VideoPlayerNotes,
  VideoPlayerPicture,
  VideoPlayerPictureInPicture,
  VideoPlayerPlay,
  VideoPlayerPrevious,
  VideoPlayerRoot,
  VideoPlayerRotate,
  VideoPlayerScrubber,
  VideoPlayerSettings,
  VideoPlayerSettingsButton,
  VideoPlayerTheater,
  VideoPlayerTime,
  VideoPlayerVolume,
} from '@windmorph/react-pro';

/**
 * `VideoPlayer`'s own arrangement, written out to copy and change: every control it has, in its
 * order and its groups. A control shows only where it can do something, so with these props there
 * is no Previous, Next, Rotate, Autoplay or Theater, and what a narrow player has no room for goes
 * into the settings. Your corners, an overlay and a panel go between the parts, in the order Tab
 * should take.
 */
export function VideoPlayerPartsWhole() {
  return (
    <VideoPlayerRoot
      aria-label="A tour of the components"
      source="/media/bento/bento-light.mp4"
      width={1152}
      height={720}
      duration={18}
      captions={[{ lang: 'en', src: '/media/captions/tour-en.vtt' }]}
      className="w-full max-w-2xl"
    >
      <VideoPlayerFrame className="aspect-[1152/720] w-full rounded-corner-large">
        <VideoPlayerPicture poster={{ src: '/media/bento/bento-light.jpg' }} />
        <VideoPlayerNotes />
        <VideoPlayerMiddle />
        <VideoPlayerControls place="foot">
          <VideoPlayerScrubber />
          <VideoPlayerControlGroup>
            <VideoPlayerPlay />
            <VideoPlayerPrevious />
            <VideoPlayerNext />
          </VideoPlayerControlGroup>
          <VideoPlayerVolume />
          <VideoPlayerTime />
          <VideoPlayerControlGroup side="end">
            <VideoPlayerRotate />
            <VideoPlayerAutoplay />
            <VideoPlayerCaptionsButton />
            <VideoPlayerSettingsButton>
              <VideoPlayerSettings />
            </VideoPlayerSettingsButton>
            <VideoPlayerPictureInPicture />
            <VideoPlayerCast />
            <VideoPlayerTheater />
            <VideoPlayerFill />
            <VideoPlayerFullScreen />
          </VideoPlayerControlGroup>
        </VideoPlayerControls>
        <VideoPlayerCaptions />
      </VideoPlayerFrame>
    </VideoPlayerRoot>
  );
}
