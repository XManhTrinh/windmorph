import { InlineCode } from '../../components/inline-code';
import { IntentLink } from '../../components/intent-link';
import { exampleSection } from './example-list';
import type { ComponentDoc } from './doc';

const TEXT = 'text-body-large text-on-surface-variant';
const LIST = `flex flex-col gap-2 ps-5 ${TEXT} [&>li]:list-disc`;
const HEADING = 'text-headline-small text-on-surface';
const SECTION = 'flex flex-col gap-3';

/** Where each prop of the ready-made player goes in one built from the parts. */
const PROPS: readonly (readonly [props: string, part: string, as: string])[] = [
  [
    'poster, posterLoading, posterDelay, fit, tap, doubleTap, pictureMutedPress, videoRef, videoProps',
    'VideoPlayerPicture',
    'the same',
  ],
  ['topStart, topEnd, bottomStart, bottomEnd', 'VideoPlayerCorner', 'place'],
  ['overlay', 'VideoPlayerOverlay', 'its own props'],
  ['panel', 'VideoPlayerPanel', 'its own props'],
  ['layout', 'VideoPlayerControls, VideoPlayerControlGroup', 'place, side'],
  ['topShade', 'VideoPlayerControls', 'the same, at the top'],
  ['controls', 'VideoPlayerControl', 'its own props'],
  [
    'timeDisplay, defaultTimeDisplay, onTimeDisplayChange',
    'VideoPlayerTime',
    'display, defaultDisplay, onDisplayChange',
  ],
  ['previousPreview, nextPreview', 'VideoPlayerPrevious, VideoPlayerNext', 'preview'],
  ['settings', 'VideoPlayerSettingsButton', 'children'],
  ['settingsBadge', 'VideoPlayerSettingsButton', 'badge'],
  ['playPauseMark', 'VideoPlayerMiddle', 'mark'],
  ['progressLine', 'VideoPlayerProgress', 'the part itself'],
  ['ended', 'VideoPlayerOverlay', 'your own, shown once the state says ended'],
];

function PropsToParts() {
  const caption = 'Where each prop of VideoPlayer goes';
  return (
    <div
      role="region"
      aria-label={caption}
      tabIndex={0}
      className="overflow-x-auto rounded-corner-large border border-outline-variant outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-secondary"
    >
      <table className="w-full text-start text-body-medium text-on-surface">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-surface-container text-label-large text-on-surface-variant">
          <tr>
            <th scope="col" className="px-4 py-3 text-start">
              On VideoPlayer
            </th>
            <th scope="col" className="px-4 py-3 text-start">
              The part
            </th>
            <th scope="col" className="px-4 py-3 text-start">
              There it is
            </th>
          </tr>
        </thead>
        <tbody>
          {PROPS.map(([props, part, as]) => (
            <tr key={props} className="border-t border-outline-variant">
              <th scope="row" className="px-4 py-2 text-start font-plain">
                <code>{props}</code>
              </th>
              <td className="px-4 py-2">
                <code>{part}</code>
              </td>
              <td className="px-4 py-2 text-on-surface-variant">{as}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The page of the parts a player of one's own is built from: which way to choose, and each part. */
export async function VideoPlayerPartsBody(): Promise<ComponentDoc> {
  const overview = await exampleSection([
    {
      title: 'A player arranged by you',
      file: 'video-player-parts/video-player-parts-basic',
      name: 'VideoPlayerPartsBasic',
    },
    {
      title: "The ready-made player's own arrangement, to copy and change",
      file: 'video-player-parts/video-player-parts-whole',
      name: 'VideoPlayerPartsWhole',
    },
    {
      title: 'Chapters beside the picture, reading the player',
      file: 'video-player-parts/video-player-parts-chapters',
      name: 'VideoPlayerPartsChapters',
    },
    {
      title: 'Short vertical videos in a list that swipes',
      file: 'video-player-parts/video-player-parts-shorts',
      name: 'VideoPlayerPartsShorts',
    },
    {
      title: 'The picture alone',
      file: 'video-player-parts/video-player-parts-picture',
      name: 'VideoPlayerPartsPicture',
    },
  ]);
  return {
    overview,
    guidelines: (
      <>
        <section className={SECTION}>
          <h2 id="build-your-own-player" className={HEADING}>
            Build your own player
          </h2>
          <p className={TEXT}>
            <InlineCode>VideoPlayer</InlineCode> is made of parts, and the parts are yours too: the
            picture, the scrubber, each button, the captions, the settings. Put together they are a
            player with its own arrangement and all of the ready-made one&apos;s behaviour: keys,
            touch, waiting, failures, full screen, screen readers.
          </p>
          <p className={TEXT}>Take the least that does it:</p>
          <ul className={LIST}>
            <li>
              <InlineCode>VideoPlayer</InlineCode> as it is, with <InlineCode>layout</InlineCode>{' '}
              for where the controls stand, the corners, <InlineCode>overlay</InlineCode> and{' '}
              <InlineCode>panel</InlineCode> for what is yours, and <InlineCode>icons</InlineCode>{' '}
              and tokens for its look. This is right for most apps: a feature added to the player
              later is there for you too.
            </li>
            <li>
              The parts, when the player is another shape: a scrubber on the edge, a row of actions
              beside the picture, controls that stay, or hardly any controls at all. What you leave
              out isn&apos;t there.
            </li>
            <li>
              The hooks alone (<InlineCode>useVideoPlayerState</InlineCode>,{' '}
              <InlineCode>useVideoPlayer</InlineCode>, <InlineCode>useVideoPlayerCast</InlineCode>),
              in either, for one control or one line of words of your own.
            </li>
          </ul>
        </section>

        <section className={SECTION}>
          <h2 id="root-frame-and-picture" className={HEADING}>
            The root, the frame and the picture
          </h2>
          <ul className={LIST}>
            <li>
              <InlineCode>VideoPlayerRoot</InlineCode> holds the state, the keys and the
              player&apos;s name, and has no look. It takes the video and everything about playing
              it: <InlineCode>source</InlineCode>, <InlineCode>sourceKey</InlineCode>,{' '}
              <InlineCode>duration</InlineCode>, <InlineCode>captions</InlineCode>,{' '}
              <InlineCode>chapters</InlineCode>, <InlineCode>inView</InlineCode>,{' '}
              <InlineCode>mini</InlineCode>, <InlineCode>castSource</InlineCode>,{' '}
              <InlineCode>labels</InlineCode>, <InlineCode>icons</InlineCode> and the rest, as{' '}
              <InlineCode>VideoPlayer</InlineCode> does.
            </li>
            <li>
              <InlineCode>VideoPlayerFrame</InlineCode> goes inside it, once: the box the picture
              and everything over it stand in, and what goes full screen. Its size, its shape and
              its corners are yours, by <InlineCode>className</InlineCode>. Something beside the
              frame, still in the root, keeps the player&apos;s keys and state and stays out of full
              screen.
            </li>
            <li>
              <InlineCode>VideoPlayerPicture</InlineCode> goes in the frame, once: the video and its
              poster. What concerns the picture alone is set here: <InlineCode>poster</InlineCode>,{' '}
              <InlineCode>fit</InlineCode>, <InlineCode>tap</InlineCode>,{' '}
              <InlineCode>doubleTap</InlineCode>, <InlineCode>videoRef</InlineCode>,{' '}
              <InlineCode>videoProps</InlineCode>. With no <InlineCode>VideoPlayerPlay</InlineCode>{' '}
              among the parts it is itself the button that plays and pauses.
            </li>
            <li>
              The frame lays its parts out by what they are, so their order decides one thing: the
              order Tab goes through them. An element of yours round a part of the player needs{' '}
              <InlineCode>display: contents</InlineCode> (the class{' '}
              <InlineCode>contents</InlineCode>), or the part can&apos;t be placed.
            </li>
            <li>
              The parts read the player from the root, so they work in components of your own at any
              depth, and only inside a root.
            </li>
            <li>
              A prop of <InlineCode>VideoPlayer</InlineCode> that isn&apos;t in this table goes on
              the root, but for <InlineCode>classNames</InlineCode>: each part has its own.
            </li>
          </ul>
          <PropsToParts />
        </section>

        <section className={SECTION}>
          <h2 id="over-the-picture" className={HEADING}>
            What stands over the picture
          </h2>
          <ul className={LIST}>
            <li>
              <InlineCode>VideoPlayerMiddle</InlineCode>: Play and Replay, the waiting mark, the
              words of a failure with Try again, a lost connection, and the mark a key or a press
              leaves (<InlineCode>mark</InlineCode>). Without it a person sees no reason why a video
              doesn&apos;t play, so keep it unless you show that yourself.
            </li>
            <li>
              <InlineCode>VideoPlayerNotes</InlineCode>: &ldquo;Turn sound on&rdquo; and
              &ldquo;Resumed from&rdquo; with Start over. Use it with{' '}
              <InlineCode>autoPlay</InlineCode>, <InlineCode>inView</InlineCode> or{' '}
              <InlineCode>resumeFrom</InlineCode>.
            </li>
            <li>
              <InlineCode>VideoPlayerCaptions</InlineCode>: the lines of the captions. It is needed
              for any to show, with <InlineCode>captions</InlineCode> on the root.
            </li>
            <li>
              <InlineCode>VideoPlayerCorner</InlineCode>, at one of four places (
              <InlineCode>place</InlineCode>), for a title, a tag, a logo or a button.{' '}
              <InlineCode>hides</InlineCode> has it come and go with the controls,{' '}
              <InlineCode>pressable</InlineCode> has the one at <InlineCode>bottom-end</InlineCode>{' '}
              take presses, as the other three do by themselves, <InlineCode>raised</InlineCode>{' '}
              keeps one at the foot over the bar&apos;s height, and <InlineCode>inMini</InlineCode>{' '}
              keeps it in the small player.
            </li>
            <li>
              <InlineCode>VideoPlayerOverlay</InlineCode>: a layer for cards, or a full card with{' '}
              <InlineCode>blocking</InlineCode>. <InlineCode>VideoPlayerPanel</InlineCode>: episodes
              or more videos, opened by a <InlineCode>VideoPlayerControl</InlineCode> with{' '}
              <InlineCode>panel</InlineCode>.
            </li>
            <li>
              <InlineCode>VideoPlayerProgress</InlineCode>: a thin line along the foot while the
              controls are hidden, which can&apos;t be pressed.{' '}
              <InlineCode>VideoPlayerSkip</InlineCode> and{' '}
              <InlineCode>VideoPlayerCountdown</InlineCode> stand in a corner or on a card.
            </li>
          </ul>
        </section>

        <section className={SECTION}>
          <h2 id="rows-of-controls" className={HEADING}>
            Rows of controls
          </h2>
          <ul className={LIST}>
            <li>
              <InlineCode>VideoPlayerControls</InlineCode> is a row at the{' '}
              <InlineCode>top</InlineCode>, in the <InlineCode>middle</InlineCode> or at the{' '}
              <InlineCode>foot</InlineCode>. All the rows come and go together.{' '}
              <InlineCode>alwaysShown</InlineCode> keeps one on the picture, always or on a touch
              screen alone (<InlineCode>touch</InlineCode>), where a tap that plays and pauses
              brings no controls.
            </li>
            <li>
              <InlineCode>VideoPlayerControlGroup</InlineCode> is one container, and{' '}
              <InlineCode>side</InlineCode> is where in the row it stands:{' '}
              <InlineCode>start</InlineCode>, <InlineCode>center</InlineCode> or{' '}
              <InlineCode>end</InlineCode>. <InlineCode>VideoPlayerVolume</InlineCode>,{' '}
              <InlineCode>VideoPlayerTime</InlineCode> and{' '}
              <InlineCode>VideoPlayerSettingsButton</InlineCode> take a{' '}
              <InlineCode>side</InlineCode> too, for when they stand alone.
            </li>
            <li>
              The buttons: <InlineCode>VideoPlayerPlay</InlineCode>,{' '}
              <InlineCode>VideoPlayerPrevious</InlineCode>, <InlineCode>VideoPlayerNext</InlineCode>
              , <InlineCode>VideoPlayerRotate</InlineCode>,{' '}
              <InlineCode>VideoPlayerAutoplay</InlineCode>,{' '}
              <InlineCode>VideoPlayerCaptionsButton</InlineCode>,{' '}
              <InlineCode>VideoPlayerPictureInPicture</InlineCode>,{' '}
              <InlineCode>VideoPlayerCast</InlineCode>, <InlineCode>VideoPlayerFill</InlineCode>,{' '}
              <InlineCode>VideoPlayerTheater</InlineCode> and{' '}
              <InlineCode>VideoPlayerFullScreen</InlineCode>. Each takes an{' '}
              <InlineCode>icon</InlineCode> and a <InlineCode>preview</InlineCode>, and any can
              stand in any place. The scrubber&apos;s place is the foot: what it says opens over its
              line.
            </li>
            <li>
              Along the top and in the middle, the room between the controls is the picture&apos;s:
              a press there plays and pauses. That goes for an element of your own round some of
              them too. In one, mark what takes a press without being a link, a button or a field{' '}
              <InlineCode>data-takes-press</InlineCode>.
            </li>
            <li>
              A button shows only where it can do something: Previous and Next with{' '}
              <InlineCode>onPrevious</InlineCode> and <InlineCode>onNext</InlineCode> on the root,
              Rotate with <InlineCode>rotatable</InlineCode>, Autoplay with{' '}
              <InlineCode>onAutoplayNextChange</InlineCode>, Captions with{' '}
              <InlineCode>captions</InlineCode>, Theater with{' '}
              <InlineCode>onTheaterChange</InlineCode>, and the television while a device is near.
            </li>
            <li>
              <InlineCode>VideoPlayerSettingsButton</InlineCode>, once, takes the settings as its
              children, <InlineCode>&lt;VideoPlayerSettings /&gt;</InlineCode> or your own. With it,
              a row that runs out of room folds its least important controls into the settings;
              without it, the row wraps.
            </li>
            <li>
              On a touch screen <InlineCode>VideoPlayerFill</InlineCode>, or the settings, is what
              gives a player of yours the two-finger gesture that fills the screen, so there is
              always a way to it with one finger.
            </li>
          </ul>
        </section>

        <section className={SECTION}>
          <h2 id="the-scrubber" className={HEADING}>
            The scrubber, on the bar or on the edge
          </h2>
          <ul className={LIST}>
            <li>
              <InlineCode>VideoPlayerScrubber</InlineCode> goes in the row at the foot, on a line of
              its own. Chapters, pictures, the curve and the marks come from the root.
            </li>
            <li>
              <InlineCode>placement=&quot;edge&quot;</InlineCode> puts it on the player&apos;s foot
              edge instead, straight in the frame: a thin line that stays while the controls are
              hidden and grows as it is pointed at, dragged or focused. A press or a sideways drag
              on it only seeks, and a swipe up or down from it still scrolls the page. It takes the
              place of <InlineCode>VideoPlayerProgress</InlineCode>.
            </li>
            <li>
              <InlineCode>step</InlineCode> is how many seconds an arrow key moves it: 5, or 1 for a
              short video. <InlineCode>seekWhileDragging</InlineCode> has the video follow the
              handle, which suits a short file; for a long stream it asks for much that is never
              watched.
            </li>
          </ul>
        </section>

        <section className={SECTION}>
          <h2 id="hooks" className={HEADING}>
            State for something of your own
          </h2>
          <ul className={LIST}>
            <li>
              <InlineCode>useVideoPlayerState(selector)</InlineCode> gives one thing of the
              player&apos;s state and draws again only when it changes: the title of the chapter,
              whether it plays, <InlineCode>seek</InlineCode>. Have the selector give a number, a
              word or something the state already holds, not a new object each time.
            </li>
            <li>
              <InlineCode>useVideoPlayer()</InlineCode> gives all of it, and draws at each step of
              the time. Use it for something that shows the time.
            </li>
            <li>
              <InlineCode>useVideoPlayerCast()</InlineCode> gives <InlineCode>available</InlineCode>
              , <InlineCode>remote</InlineCode> and <InlineCode>open()</InlineCode>, the
              browser&apos;s own picker of televisions, for a button in the place of{' '}
              <InlineCode>VideoPlayerCast</InlineCode>. Devices are looked for only while a
              component that calls it is on the page.
            </li>
            <li>
              From outside the player, <InlineCode>playerRef</InlineCode> on the root has{' '}
              <InlineCode>play</InlineCode>, <InlineCode>pause</InlineCode> and{' '}
              <InlineCode>seek</InlineCode>. A list beside the frame that marks the chapter being
              played goes in the root and selects it from the state; beside a ready-made{' '}
              <InlineCode>VideoPlayer</InlineCode>, work it out from{' '}
              <InlineCode>onTimeUpdate</InlineCode>.
            </li>
          </ul>
        </section>
      </>
    ),
    api: (
      <section className={SECTION}>
        <h2 id="theming-and-tokens" className={HEADING}>
          Theming &amp; tokens
        </h2>
        <p className={TEXT}>
          The parts have the tokens of <InlineCode>VideoPlayer</InlineCode>,{' '}
          <InlineCode>--wm-video-player-*</InlineCode>, and the shared{' '}
          <InlineCode>--wm-on-media-*</InlineCode> ones: set them on the root, the frame or any
          ancestor. The root and the frame carry the player&apos;s <InlineCode>data-*</InlineCode>{' '}
          state, so a style of yours can follow it. <InlineCode>className</InlineCode> goes on a
          part&apos;s own element, and those that hold more than one take{' '}
          <InlineCode>classNames</InlineCode>.
        </p>
        <p className={TEXT}>
          The tables of the tokens are on the page of the{' '}
          <IntentLink href="/components/video-player/api" className="text-primary underline">
            Video player
          </IntentLink>
          .
        </p>
      </section>
    ),
  };
}
