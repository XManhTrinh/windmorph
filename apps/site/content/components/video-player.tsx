import type { ComponentDoc } from './doc';
import {
  mediaSliderTokenSet,
  onMediaTokenSet,
  videoPlayerCountdownTokenSet,
  videoPlayerMiniTokenSet,
  videoPlayerPanelTokenSet,
  videoPlayerProgressTokenSet,
  videoPlayerTokenSet,
} from '@windmorph/react-pro';
import { TokenTable } from '../../components/token-table';
import { InlineCode } from '../../components/inline-code';
import { IntentLink } from '../../components/intent-link';
import { CodeList, exampleSection } from './example-list';

const TEXT = 'text-body-large text-on-surface-variant';
const LIST = `flex flex-col gap-2 ps-5 ${TEXT} [&>li]:list-disc`;
const HEADING = 'text-headline-small text-on-surface';
const SECTION = 'flex flex-col gap-3';

const SLOTS = [
  'root',
  'video',
  'poster',
  'cast',
  'middle',
  'mark',
  'notice',
  'controls',
  'scrubber',
  'bar',
  'container',
  'control',
  'time',
  'captions',
  'bars',
  'volume',
  'sound',
  'resumed',
  'ended',
  'overlay',
  'progressLine',
  'panel',
  'panelContent',
  'topBar',
  'middleControls',
  'topStart',
  'topEnd',
  'bottomStart',
  'bottomEnd',
];

/** VideoPlayer page body: examples, behaviour, options, the source, its parts and tokens. */
export async function VideoPlayerBody(): Promise<ComponentDoc> {
  const overview = await exampleSection([
    {
      title: 'With nothing set',
      file: 'video-player/video-player-basic',
      name: 'VideoPlayerBasic',
    },
    {
      title: 'Captions, chapters, Next, Rotate, Autoplay and Theater',
      file: 'video-player/video-player-controls',
      name: 'VideoPlayerControls',
    },
    {
      title: 'Speeds up to 4×, with a locked preset',
      file: 'video-player/video-player-speeds',
      name: 'VideoPlayerSpeeds',
    },
    {
      title: 'The scrim look, a control of your own and the end',
      file: 'video-player/video-player-look',
      name: 'VideoPlayerLook',
    },
    {
      title: 'A phone’s layout: a top bar and Play in the middle',
      file: 'video-player/video-player-phone',
      name: 'VideoPlayerPhone',
    },
    {
      title: 'Play alone, Previous and Next together',
      file: 'video-player/video-player-groups',
      name: 'VideoPlayerGroups',
    },
    {
      title: 'A teaser pill and a channel’s logo',
      file: 'video-player/video-player-teaser',
      name: 'VideoPlayerTeaser',
    },
    {
      title: 'The running total of a skip on the scrubber',
      file: 'video-player/video-player-skip-total',
      name: 'VideoPlayerSkipTotal',
    },
    {
      title: 'A title, a row of actions and a logo',
      file: 'video-player/video-player-corners',
      name: 'VideoPlayerCorners',
    },
    {
      title: 'Episodes in a panel, one player for all of them',
      file: 'video-player/video-player-episodes',
      name: 'VideoPlayerEpisodes',
    },
    {
      title: 'Skip intro, and cards towards the end',
      file: 'video-player/video-player-cards',
      name: 'VideoPlayerCards',
    },
    {
      title: 'A picture, a curve and marks on the scrubber',
      file: 'video-player/video-player-moments',
      name: 'VideoPlayerMoments',
    },
    {
      title: 'How the captions look',
      file: 'video-player/video-player-captions-look',
      name: 'VideoPlayerCaptionsLook',
    },
    {
      title: 'Icons and colours of your own',
      file: 'video-player/video-player-icons',
      name: 'VideoPlayerIcons',
    },
    {
      title: 'A film with a break of two advertisements',
      file: 'video-player/video-player-advertisement',
      name: 'VideoPlayerAdvertisement',
    },
    {
      title: 'A small player that follows the page',
      file: 'video-player/video-player-mini',
      name: 'VideoPlayerMini',
    },
    {
      title: 'From page to page, in a layout that stays',
      file: 'video-player/video-player-mini-pages',
      name: 'VideoPlayerMiniPages',
    },
    {
      title: 'A stream, with an address for a television',
      file: 'video-player/video-player-television',
      name: 'VideoPlayerTelevision',
    },
    {
      title: 'A casting kit of your own',
      file: 'video-player/video-player-casting-kit',
      name: 'VideoPlayerCastingKit',
    },
    {
      title: 'A stream an engine drives',
      file: 'video-player/video-player-engine',
      name: 'VideoPlayerEngine',
    },
  ]);
  return {
    overview,
    guidelines: (
      <>
        <section className={SECTION}>
          <h2 id="purpose" className={HEADING}>
            Purpose
          </h2>
          <p className={TEXT}>
            A video player that is complete with nothing set: its own controls, keys, touch gestures
            and states, over any <InlineCode>&lt;video&gt;</InlineCode>, a plain file or a stream an
            engine drives. It is drawn in the theme&apos;s colour roles, shapes, type and springs,
            built from the core&apos;s icon buttons, tooltips and loading indicator and Pro&apos;s{' '}
            <InlineCode>MediaTimeSlider</InlineCode>.
          </p>
          <p className={TEXT}>
            M3 has no video player. For a scrubber alone (an audio player of your own), use the{' '}
            <InlineCode>MediaTimeSlider</InlineCode>; for a video&apos;s length on a card, the{' '}
            <InlineCode>DurationTag</InlineCode>.
          </p>
        </section>
        <section className={SECTION}>
          <h2 id="states" className={HEADING}>
            States
          </h2>
          <ul className={LIST}>
            <li>
              Before anything is asked for, the poster shows with Play in the middle, and nothing of
              the video is downloaded: the source is set on the{' '}
              <InlineCode>&lt;video&gt;</InlineCode> only when Play is first pressed.{' '}
              <InlineCode>posterLoading=&quot;eager&quot;</InlineCode> loads a page&apos;s main
              poster at once. <InlineCode>preload</InlineCode> loads something ahead for a video
              that is likely next: <InlineCode>metadata</InlineCode> its length and shape,{' '}
              <InlineCode>auto</InlineCode> as much as the browser cares to.
            </li>
            <li>
              Loading and buffering keep the picture and show the waiting mark after 500ms, in the
              on-media ink (<InlineCode>icons.loading</InlineCode> replaces it). With Play in the
              middle by <InlineCode>layout</InlineCode>, Play wears the mark instead and stays
              pressable. Paused, the controls stay until a finger&apos;s tap on the picture puts
              them away, unless <InlineCode>controlsWhilePaused=&#123;false&#125;</InlineCode> lets
              them go as on a short video; playing, they go after 2.6 seconds without the pointer
              moving, unless it rests on a bar or the scrubber, or on something to press in a
              corner.
            </li>
            <li>
              Ended shows Replay in the middle and on the bar, or your{' '}
              <InlineCode>ended</InlineCode> content in the middle with Replay on the bar. In a low
              player your content keeps above the bar, and in the lowest the scrubber gives it its
              room.
            </li>
            <li>
              Failed shows &ldquo;Couldn&apos;t load video&rdquo; with Try again, which reloads and
              plays from the same place, as Play and K do. Offline while buffering, it says so and
              carries on when the connection is back, also when it failed meanwhile; a video that
              was paused stays paused, and one that failed while online waits for Try again. Both
              are said at once.
            </li>
            <li>
              Where the browser won&apos;t start a video with sound by itself, it starts muted with
              &ldquo;Turn sound on&rdquo; at the top start. Given{' '}
              <InlineCode>resumeFrom</InlineCode>, it starts there and says &ldquo;Resumed from
              12:34&rdquo; with Start over, until 8 seconds have played; in a small player it comes
              once Play has gone (<InlineCode>resumeNote=&#123;false&#125;</InlineCode> starts there
              without a word). Before it plays, the time and the scrubber stand there too. A place
              chosen before the video has loaded wins over it, and a skip pressed then counts from
              it.
            </li>
            <li>
              One video plays at a time on a page: starting one pauses the one before, which stays
              paused, also when it had failed or its file was changing.
            </li>
            <li>
              Another <InlineCode>source</InlineCode> (another quality, a renewed link) keeps the
              place, the speed, the sound, the captions, the playing and the last frame; paused, it
              stays paused. A link renewed in <InlineCode>onError</InlineCode> plays on without
              another press. While it loads, the player stands at the place it goes back to, and{' '}
              <InlineCode>onTimeUpdate</InlineCode> isn&apos;t called with 0.
            </li>
            <li>
              Hidden by React&apos;s <InlineCode>&lt;Activity&gt;</InlineCode>, it pauses, unless it
              is watched in picture-in-picture. Shown again it is where it was, and plays on only if
              it had started by itself and was playing.
            </li>
            <li>
              The root carries <InlineCode>data-state</InlineCode> (<InlineCode>poster</InlineCode>,{' '}
              <InlineCode>loading</InlineCode>, <InlineCode>buffering</InlineCode>,{' '}
              <InlineCode>playing</InlineCode>, <InlineCode>paused</InlineCode>,{' '}
              <InlineCode>ended</InlineCode>, <InlineCode>failed</InlineCode>,{' '}
              <InlineCode>offline</InlineCode>), <InlineCode>data-controls-shown</InlineCode>,{' '}
              <InlineCode>data-look</InlineCode>, <InlineCode>data-theater</InlineCode>,{' '}
              <InlineCode>data-fullscreen</InlineCode>, <InlineCode>data-pip</InlineCode>,{' '}
              <InlineCode>data-mini</InlineCode>, <InlineCode>data-remote</InlineCode> (
              <InlineCode>connecting</InlineCode> or <InlineCode>connected</InlineCode>, to a
              television) and <InlineCode>data-settings-open</InlineCode>.
            </li>
          </ul>
        </section>
        <section className={SECTION}>
          <h2 id="pointer-and-touch" className={HEADING}>
            Pointer and touch
          </h2>
          <ul className={LIST}>
            <li>
              The controls come when the pointer moves over the picture and go when it leaves or
              rests on the picture; they stay while it rests on a bar or the scrubber or holds one
              down, while keyboard focus is among them, while the settings are open, while the
              scrubber or the volume is dragged, and while the video isn&apos;t playing, unless{' '}
              <InlineCode>controlsWhilePaused=&#123;false&#125;</InlineCode>. A finger&apos;s tap
              puts them away all the same. Hidden, they stay in the tab order, and focus arriving by
              keyboard shows them.
            </li>
            <li>
              A mouse click on the picture plays or pauses, and leaves Play or Pause in the middle
              for a moment, as Space and K do; a double click toggles full screen.{' '}
              <InlineCode>playPauseMark=&#123;false&#125;</InlineCode> leaves no mark, and{' '}
              <InlineCode>&quot;stay&quot;</InlineCode> rests Play there while the video is paused.
            </li>
            <li>
              Holding the picture, or Space, for half a second on a playing video plays it at double
              speed until it is let go. <InlineCode>holdPlaybackRate</InlineCode> is that speed, or{' '}
              <InlineCode>false</InlineCode> for none, and <InlineCode>holdMark</InlineCode> where
              it shows: on the scrubber&apos;s handle, at the <InlineCode>top</InlineCode>, or
              nowhere. It isn&apos;t a change of speed, so{' '}
              <InlineCode>onPlaybackRateChange</InlineCode> isn&apos;t called. With a speed to hold,
              Space plays and pauses as it is let go; K always acts as it is pressed.
            </li>
            <li>
              A tap shows the controls, or hides them, on a paused video too; before the start, at
              the end and after a failure they stay. Two taps within 300ms on the left third go back
              10 seconds, on the right third forward 10, with a mark at that side.{' '}
              <InlineCode>tap</InlineCode> and <InlineCode>doubleTap</InlineCode> change both, as a
              short video does.
            </li>
            <li>
              The time is a button: a press switches between what has played (
              <InlineCode>1:42 / 3:09</InlineCode>) and what is left (
              <InlineCode>-1:27 / 3:09</InlineCode>). <InlineCode>timeDisplay</InlineCode>,{' '}
              <InlineCode>defaultTimeDisplay</InlineCode> and{' '}
              <InlineCode>onTimeDisplayChange</InlineCode> hold the choice. While the length
              isn&apos;t known, it is words alone.
            </li>
            <li>
              Skips by key (the arrows&apos; 5 seconds, J and L&apos;s 10) and double taps add up: a
              press within 1.5 seconds of the last one is counted from where that press went, so
              quick presses add up even when the video is slow to catch up.{' '}
              <InlineCode>skipMark</InlineCode> says where their mark shows:{' '}
              <InlineCode>side</InlineCode> (the default) is a round mark at the side of the
              picture, with its icon. <InlineCode>scrubber</InlineCode> grows the scrubber&apos;s
              handle into a pill holding the running total (<InlineCode>+15</InlineCode>,{' '}
              <InlineCode>−10</InlineCode>, <InlineCode>0</InlineCode>), and the scrubber shows by
              itself, without the row of controls. Pressing the other way takes away, and only time
              really moved counts: 3 seconds from the end, a skip forward says{' '}
              <InlineCode>+3</InlineCode>. The pill goes 1.5 seconds after the last press (
              <InlineCode>--wm-video-player-skip-total-stay</InlineCode>), and the total is said
              once then (&quot;Forward 15 seconds&quot;; &quot;Skip undone&quot; when the presses
              cancel out; &quot;Start of video&quot; or &quot;End of video&quot; when nothing
              moved), never press by press. A loop starting again, or the system&apos;s own controls
              moving the video, ends the total without a word, and the next skip counts from there.
              The scrubber&apos;s own arrows, once it has focus, count in the same total; the
              scrubber says its new time for them, so no total is said as well. Captions lift above
              it. A double tap keeps its side mark, with the total on it, and so does a key where
              the scrubber isn&apos;t on screen. Under reduced motion the pill comes and goes at
              once.
            </li>
            <li>
              A held key acts once, your controls&apos; shortcuts included; only the skips and the
              volume go on. The Down arrow leaves a muted video muted.
            </li>
            <li>
              Full screen takes the whole frame, controls and captions included; a phone without
              element full screen uses the video&apos;s own player. Picture-in-picture shows where
              the browser has it, from a 30rem player, unless your{' '}
              <InlineCode>videoProps</InlineCode> have{' '}
              <InlineCode>disablePictureInPicture</InlineCode>. A button the browser can&apos;t do
              keeps its place, invisible, so nothing under the pointer moves.
            </li>
            <li>
              In full screen on a phone or a tablet, two fingers moving apart fill the screen with
              the picture, its edges cut, and closing show the whole of it again. The{' '}
              <InlineCode>fill</InlineCode> control does the same with one finger, and is in the
              settings where your <InlineCode>layout</InlineCode> doesn&apos;t name it.{' '}
              <InlineCode>fullScreenFit</InlineCode>, <InlineCode>defaultFullScreenFit</InlineCode>{' '}
              and <InlineCode>onFullScreenFitChange</InlineCode> hold it;{' '}
              <InlineCode>fullScreenFit</InlineCode> alone keeps it as it is, with neither the pinch
              nor the control. An iPhone&apos;s own full screen has its own way.
            </li>
          </ul>
        </section>
        <section className={SECTION}>
          <h2 id="options" className={HEADING}>
            Options
          </h2>
          <ul className={LIST}>
            <li>
              <InlineCode>captions</InlineCode> (WebVTT tracks): a Captions button and C. The player
              draws the lines itself, as plain text (cue markup is stripped), and names each track
              in the reader&apos;s language from its code. Each line runs in its own language&apos;s
              direction. C turns on the track last chosen, then the page&apos;s language, then the
              first. Two tracks in one language need an <InlineCode>id</InlineCode> each, which{' '}
              <InlineCode>captionsLang</InlineCode> then holds. In picture-in-picture and a
              phone&apos;s own full screen the browser draws the chosen track.
            </li>
            <li>
              <InlineCode>captionsLook</InlineCode> is how the lines look: the{' '}
              <InlineCode>size</InlineCode> of the words (<InlineCode>sm</InlineCode>,{' '}
              <InlineCode>md</InlineCode>, <InlineCode>lg</InlineCode>) and the{' '}
              <InlineCode>ground</InlineCode> behind them (<InlineCode>none</InlineCode>, where the
              letters have a dark edge, <InlineCode>shade</InlineCode> or{' '}
              <InlineCode>solid</InlineCode>). The settings have a row for each while there are
              captions. The player keeps nothing between visits: store what{' '}
              <InlineCode>onCaptionsLookChange</InlineCode> tells you and give it back.
            </li>
            <li>
              <InlineCode>chapters</InlineCode> split the scrubber, each segment&apos;s title in the
              bubble over the time.
            </li>
            <li>
              <InlineCode>onNext</InlineCode> adds Next beside Play (Shift+N);{' '}
              <InlineCode>rotatable</InlineCode> adds Rotate (R, Shift+R back), turning only the
              picture a quarter at a time and saying the turn (&ldquo;Rotated 90°&rdquo;,
              &ldquo;Upright&rdquo;) from the key, the button or the settings&apos; row alike;{' '}
              <InlineCode>onAutoplayNextChange</InlineCode> adds the Autoplay switch, which the
              player only shows and reports; <InlineCode>onTheaterChange</InlineCode> adds Theater
              (T) from <InlineCode>theaterFrom</InlineCode>, with the page&apos;s layout left to
              you. <InlineCode>theaterFrom</InlineCode> is a window size class (
              <InlineCode>expanded</InlineCode> by default) or a named container and its width,{' '}
              <InlineCode>{"{ container: 'watch', min: '48rem' }"}</InlineCode>, for a page that
              lays itself out by its own room: one column beside a side pane in a wide window offers
              no theater. Either way the button shows by CSS, so the server&apos;s HTML is right,
              and T works only where the button shows.
            </li>
            <li>
              <InlineCode>onPrevious</InlineCode> adds Previous before Next (Shift+P); it folds into
              the settings just before Next does. <InlineCode>previousPreview</InlineCode> and{' '}
              <InlineCode>nextPreview</InlineCode> show a card over those buttons on pointing and
              keyboard focus: a picture and a title, say. Nothing in it can be pressed, and a finger
              sees none.
            </li>

            <li>
              <InlineCode>playbackRates</InlineCode> are the speeds &lt; and &gt; step through,{' '}
              <InlineCode>loop</InlineCode> the <InlineCode>&lt;video&gt;</InlineCode>&apos;s own
              loop. Every state takes the controlled and uncontrolled pair (
              <InlineCode>loop</InlineCode>, <InlineCode>defaultLoop</InlineCode>,{' '}
              <InlineCode>onLoopChange</InlineCode>), <InlineCode>volume</InlineCode> and{' '}
              <InlineCode>muted</InlineCode> too; a mute the browser forced is never reported as the
              person&apos;s.
            </li>
            <li>
              <InlineCode>playbackRatePresets</InlineCode> are the speeds a press away on the
              settings&apos; Playback speed page (1, 1.25, 1.5 and 2 by default, those within{' '}
              <InlineCode>playbackRates</InlineCode>), whose slider runs from the slowest to the
              fastest of <InlineCode>playbackRates</InlineCode>. A preset can carry a caption, a
              mark before its figure, or be disabled: a locked speed changes nothing and calls{' '}
              <InlineCode>onPlaybackRatePresetPress</InlineCode>, which every preset press calls.
            </li>
            <li>
              <InlineCode>playerRef</InlineCode> hands you a{' '}
              <InlineCode>VideoPlayerHandle</InlineCode> with <InlineCode>play</InlineCode>,{' '}
              <InlineCode>pause</InlineCode>, <InlineCode>seek(seconds)</InlineCode>,{' '}
              <InlineCode>toggleFullScreen</InlineCode> and{' '}
              <InlineCode>togglePictureInPicture</InlineCode> (the last two only inside a press or
              key handler). <InlineCode>posterDelay</InlineCode> holds the poster back where a
              player follows another, so it never flashes between the two.
            </li>
            <li>
              <InlineCode>settings</InlineCode> takes a <InlineCode>VideoPlayerSettings</InlineCode>
              : a Settings button joins the bar after Captions, and its panel opens over the
              picture. On a narrow player, Autoplay and Rotate move from the bar into it.
            </li>
            <li>
              The bar never runs past the player. Under the width its controls need it folds them
              into Settings, least important first (the television, Rotate, Autoplay, Theater mode,
              Picture-in-picture, filling the screen, your own <InlineCode>controls</InlineCode>,
              Previous, Next, Captions, Mute, then the time), keeping Play, Settings and Full screen
              to the last, so every control stays reachable down to 160px. A folded control is a row
              with the same state, words and keys; a Settings button shows whenever something is
              folded, with only the folded rows when you gave no <InlineCode>settings</InlineCode>.
            </li>
            <li>
              <InlineCode>inView</InlineCode>, for a feed: <InlineCode>pause</InlineCode> pauses it
              when less than 60% is in view or <InlineCode>covered</InlineCode>;{' '}
              <InlineCode>play</InlineCode> also starts it while in view (never under reduced
              motion, nor after the person paused it), muted with &quot;Turn sound on&quot;. A
              player whose sound the person turned on keeps it at every start, and one they muted
              stays muted. For a feed with one sound,{' '}
              <InlineCode>muted=&#123;false&#125;</InlineCode> starts each video with sound where
              the browser allows it, and muted with &quot;Turn sound on&quot; where it refuses, as{' '}
              <InlineCode>autoPlay</InlineCode> does. With{' '}
              <InlineCode>pictureMutedPress=&quot;sound&quot;</InlineCode>, the first press on a
              picture the player started without sound turns the sound on, keeps it playing and
              shows the controls; later presses play and pause (a click) or show and hide the
              controls (a tap), as with the default <InlineCode>toggle</InlineCode>. While the video
              plays in picture-in-picture, leaving the view doesn&apos;t pause it.
            </li>
            <li>
              <InlineCode>layout</InlineCode> places the controls, by the player&apos;s own width:
              under <InlineCode>compactBelow</InlineCode> (30rem) the{' '}
              <InlineCode>compact</InlineCode> placement, from it the <InlineCode>wide</InlineCode>{' '}
              one. A placement has a <InlineCode>top</InlineCode> bar and the{' '}
              <InlineCode>foot</InlineCode>&apos;s bar, each with a <InlineCode>start</InlineCode>,
              a <InlineCode>center</InlineCode> and an <InlineCode>end</InlineCode>, and the{' '}
              <InlineCode>middle</InlineCode> of the picture. Each is a list of groups, and a group
              is one container, its controls in your order: <InlineCode>playPause</InlineCode>,{' '}
              <InlineCode>previous</InlineCode>, <InlineCode>next</InlineCode>,{' '}
              <InlineCode>volume</InlineCode>, <InlineCode>time</InlineCode>,{' '}
              <InlineCode>rotate</InlineCode>, <InlineCode>autoplay</InlineCode>,{' '}
              <InlineCode>captions</InlineCode>, <InlineCode>settings</InlineCode>,{' '}
              <InlineCode>pip</InlineCode>, <InlineCode>cast</InlineCode>,{' '}
              <InlineCode>fill</InlineCode>, <InlineCode>theater</InlineCode>,{' '}
              <InlineCode>fullScreen</InlineCode>, and your own: give{' '}
              <InlineCode>controls</InlineCode> as an object and place each entry by its key.{' '}
              <InlineCode>center</InlineCode> stands on the player&apos;s own middle, or beside a
              side that needs the room.
            </li>
            <li>
              A side of the foot you leave out keeps its usual groups, less what you placed
              elsewhere; your controls and Settings are never lost, and Autoplay and Rotate go to
              the settings when no place names them. Under a failure or the{' '}
              <InlineCode>ended</InlineCode> slot the middle&apos;s controls stand at the foot. For
              a control that isn&apos;t always there, keep its name with nothing to draw (
              <InlineCode>&#123; share: canShare &amp;&amp; &lt;Share /&gt; &#125;</InlineCode>): it
              leaves no gap. In development the player warns of a name it doesn&apos;t know, and of
              one of yours that is its own, but for <InlineCode>cast</InlineCode> and{' '}
              <InlineCode>fill</InlineCode>, where yours stands in the player&apos;s place. The top
              bar and the middle show and hide with the foot&apos;s bar, keys work wherever a
              control sits, Tab goes top, middle, foot, and the settings open from wherever their
              button is. A group whose controls have all folded leaves no gap.
            </li>
            <li>
              <InlineCode>keys</InlineCode> says which of the player&apos;s own keys work: all, none
              (<InlineCode>false</InlineCode>), or a list, the rest then left to the page (
              <InlineCode>playPause</InlineCode>, <InlineCode>seek</InlineCode>,{' '}
              <InlineCode>volume</InlineCode>, <InlineCode>mute</InlineCode>,{' '}
              <InlineCode>captions</InlineCode>, <InlineCode>fullScreen</InlineCode>,{' '}
              <InlineCode>theater</InlineCode>, <InlineCode>speed</InlineCode>,{' '}
              <InlineCode>rotate</InlineCode>, <InlineCode>previous</InlineCode>,{' '}
              <InlineCode>next</InlineCode>, <InlineCode>shortcuts</InlineCode>). The keys of your
              own controls (<InlineCode>shortcut</InlineCode>: a letter, a symbol as it is typed or
              a named key, alone or with Shift; never Space, Enter or Tab) work whatever{' '}
              <InlineCode>keys</InlineCode> says, but for one the player still uses itself.{' '}
              <InlineCode>?</InlineCode> opens a list of the keys that work now, yours among them,
              as does a row in the settings on a device with more than touch. A{' '}
              <InlineCode>shortcut=&quot;?&quot;</InlineCode> of yours goes before it, and{' '}
              <InlineCode>shortcutsList=&#123;false&#125;</InlineCode> turns both off.
            </li>
            <li>
              <InlineCode>mediaInfo</InlineCode> (a title, an artist, an album, pictures) is what
              the system&apos;s media controls show: a locked phone, headphones, media keys. They
              then control this video, with <InlineCode>onPrevious</InlineCode> and{' '}
              <InlineCode>onNext</InlineCode> where it has them. They are the last player&apos;s in
              the page that played with sound.
            </li>
            <li>
              <InlineCode>onSeek</InlineCode> is called once a seek of the person&apos;s has reached
              its place, by any way they have, and not for your own.{' '}
              <InlineCode>seekable=&#123;false&#125;</InlineCode> closes all those ways, as an
              advertisement does, and takes Loop out of the settings; one speed in{' '}
              <InlineCode>playbackRates</InlineCode> takes their speed row out.{' '}
              <InlineCode>hasAudio=&#123;false&#125;</InlineCode>, for a video without sound, takes
              away the volume, its keys and &ldquo;Turn sound on&rdquo;.
            </li>

            <li>
              <InlineCode>look=&quot;scrim&quot;</InlineCode> draws bare controls over a gradient at
              the foot, in place of a see-through container per group (
              <InlineCode>grouped</InlineCode>, the default).
            </li>
            <li>
              <InlineCode>icons</InlineCode> replaces any of the player&apos;s icons, by a drawing
              or by a function of the control&apos;s state (
              <InlineCode>(&#123; playing, ended, reducedMotion &#125;) =&gt; …</InlineCode>). What
              a function gives stays in the page as the state changes, so an icon can run from one
              shape to the next, in the bar, in the middle and in the mark a press leaves.{' '}
              <InlineCode>replay: &apos;playPause&apos;</InlineCode> draws Replay with the same
              function.
            </li>
            <li>
              <InlineCode>labels.back</InlineCode> and <InlineCode>labels.forward</InlineCode> get
              the seconds as written and as a number, for a language&apos;s plural:{' '}
              <InlineCode>{'(seconds, count) => …'}</InlineCode>.
            </li>
          </ul>
        </section>
        <section className={SECTION}>
          <h2 id="corners-overlay-and-panel" className={HEADING}>
            Corners, overlay and panel
          </h2>
          <p className={TEXT}>
            Places over the picture for anything of yours, in full screen too. The player keeps them
            clear of its controls, and the captions clear of them.
          </p>
          <ul className={LIST}>
            <li>
              <InlineCode>topStart</InlineCode>, <InlineCode>topEnd</InlineCode>,{' '}
              <InlineCode>bottomStart</InlineCode> and <InlineCode>bottomEnd</InlineCode> take what
              stands there, or an object with it as <InlineCode>content</InlineCode> and how it
              behaves: <InlineCode>hides</InlineCode> (comes and goes with the controls),{' '}
              <InlineCode>pressable</InlineCode> (takes presses), <InlineCode>raised</InlineCode>{' '}
              (at the foot, stays over the bar&apos;s height while the controls are hidden) and{' '}
              <InlineCode>inMini</InlineCode> (is in the small player too).
            </li>
            <li>
              <InlineCode>topStart</InlineCode> with <InlineCode>hides</InlineCode> is for a title.
              It stands on the top bar&apos;s row, cut to its room (give its words{' '}
              <InlineCode>truncate</InlineCode>), over a dark shade that keeps white words at 4.5:1
              (<InlineCode>topShade</InlineCode>). Read <InlineCode>fullScreen</InlineCode> from{' '}
              <InlineCode>useVideoPlayerState</InlineCode> in it for words that show in full screen
              alone. One that stays without the controls needs a ground of its own.
            </li>
            <li>
              <InlineCode>topEnd</InlineCode> is for something you show at a moment you choose, also
              while the controls are hidden (a teaser pill): under the top bar&apos;s controls,
              never over the top start corner&apos;s &ldquo;Turn sound on&rdquo; and resumed note,
              and gone while the <InlineCode>ended</InlineCode> slot shows. Showing it doesn&apos;t
              show the controls or move focus; when it goes holding focus, focus moves to Play. The
              class <InlineCode>wm-on-media-container</InlineCode> gives a pill the controls&apos;
              own container and content colour. In a player so low that the captions reach it, it
              makes room for them while the controls show.
            </li>
            <li>
              <InlineCode>bottomStart</InlineCode> is for a tag or a row of actions, and{' '}
              <InlineCode>bottomEnd</InlineCode> for a logo, see-through at rest, that takes no
              presses unless it is <InlineCode>pressable</InlineCode>: a Skip button is{' '}
              <InlineCode>
                &#123; content: &lt;VideoPlayerSkip /&gt;, pressable: true, raised: true &#125;
              </InlineCode>
              . Both stand above the bar and move down into the corner as the controls go. Where the
              two don&apos;t fit side by side, one stands over the other. Words, a tag or a logo
              that would lie on Play show once it has gone. In a player too low for it and{' '}
              <InlineCode>topEnd</InlineCode>, a logo gives way while the controls show, and{' '}
              <InlineCode>topEnd</InlineCode> gives way to something to press there.
            </li>
            <li>
              In <InlineCode>topStart</InlineCode> and <InlineCode>bottomStart</InlineCode> only
              what can be pressed takes presses: links, buttons, fields, and anything marked{' '}
              <InlineCode>data-takes-press</InlineCode>. A press on the rest reaches the picture.
            </li>
            <li>
              <InlineCode>overlay</InlineCode> is a layer over the whole picture: cards towards the
              end, a row, a grid. The video goes on, and the picture between the cards still plays
              and pauses it. As <InlineCode>&#123; content, blocking: true &#125;</InlineCode> it is
              a full card that takes the player over (see the advertisement below), and{' '}
              <InlineCode>area: &apos;frame&apos;</InlineCode> covers the black bars beside the
              picture too.
            </li>
            <li>
              <InlineCode>panel</InlineCode> is a panel over the picture for episodes or more
              videos: <InlineCode>&#123; title, content &#125;</InlineCode>, with the rest of{' '}
              <InlineCode>VideoPlayerPanel</InlineCode>&apos;s props. A{' '}
              <InlineCode>VideoPlayerControl</InlineCode> with <InlineCode>panel</InlineCode> in{' '}
              <InlineCode>controls</InlineCode> opens and closes it, and so does its{' '}
              <InlineCode>shortcut</InlineCode>. It is as tall as what it holds up to 60% of the
              player, or as tall as <InlineCode>--wm-video-player-panel-height</InlineCode> says,
              comes from the foot, or, in a player from 42rem wide, from the end with{' '}
              <InlineCode>placement: &apos;end&apos;</InlineCode>, and closes with Escape, its close
              button or a press beside it. Give a list for several, each with an{' '}
              <InlineCode>id</InlineCode> that a control names (
              <InlineCode>panel=&quot;episodes&quot;</InlineCode>); one is open at a time.
            </li>
            <li>
              To choose a video in the panel, set the new <InlineCode>sourceKey</InlineCode>, close
              the panel, and call <InlineCode>play()</InlineCode> of{' '}
              <InlineCode>playerRef</InlineCode>, so the choice plays after a pause too.
            </li>
            <li>
              <InlineCode>ranges</InlineCode> names stretches of the video (an intro, the credits),
              each with an <InlineCode>id</InlineCode>, a <InlineCode>start</InlineCode> and an{' '}
              <InlineCode>end</InlineCode> in seconds; a time below 0 counts from the end.{' '}
              <InlineCode>onRangeChange(id, active)</InlineCode> says as the video comes into one
              and leaves it: the moment for Skip intro, or for cards over the credits. The ids are
              in <InlineCode>useVideoPlayer().ranges</InlineCode> too.
            </li>
            <li>
              In picture-in-picture, in a phone&apos;s own full screen and on a television only the
              video shows, without any of these. <InlineCode>outside</InlineCode> in{' '}
              <InlineCode>useVideoPlayer()</InlineCode> says so.
            </li>
          </ul>
        </section>
        <section className={SECTION}>
          <h2 id="moments" className={HEADING}>
            Pictures, a curve and marks on the scrubber
          </h2>
          <ul className={LIST}>
            <li>
              <InlineCode>scrubberPreview</InlineCode> shows the picture of the moment pointed at or
              dragged to, over its time, by touch too. Give the video&apos;s sheets of small
              pictures as a list of <InlineCode>tiles</InlineCode>, which{' '}
              <InlineCode>parseThumbnails(text, address)</InlineCode> makes from the common WebVTT
              file, or as a grid (<InlineCode>columns</InlineCode>, <InlineCode>rows</InlineCode>,{' '}
              <InlineCode>interval</InlineCode>). Or give a function,{' '}
              <InlineCode>(seconds, chapter) =&gt; …</InlineCode>, that draws the moment itself.
            </li>
            <li>
              No sheet is loaded before the scrubber is pointed at, and only those near it are. The
              picture keeps inside the player, takes the shape of the video, upright or wide, and
              isn&apos;t drawn where there is less than 64px for it. Its size, corners and border
              are the <InlineCode>--wm-scrubber-picture-*</InlineCode> variables.
            </li>
            <li>
              <InlineCode>scrubberGraph</InlineCode> is a curve over the scrubber: values from 0 to
              1, each for an equal stretch of the video, for how much each is watched again or
              heard. Its highest part has words (<InlineCode>labels.graphPeak</InlineCode>).
            </li>
            <li>
              <InlineCode>scrubberMarks</InlineCode> are dots at moments of the video (
              <InlineCode>at</InlineCode>, in seconds), for advertisements or highlights. The{' '}
              <InlineCode>label</InlineCode> of the one pointed at shows with the time.
            </li>
            <li>
              The picture, the curve and the dots are for the eye: screen readers have the
              scrubber&apos;s time and chapter.
            </li>
          </ul>
        </section>
        <section className={SECTION}>
          <h2 id="short-videos" className={HEADING}>
            Short vertical videos
          </h2>
          <ul className={LIST}>
            <li>
              <InlineCode>fit=&quot;cover&quot;</InlineCode> fills the player with the picture, its
              edges cut, with no black bars.
            </li>
            <li>
              <InlineCode>tap=&quot;playPause&quot;</InlineCode>: a finger&apos;s tap plays and
              pauses, in place of showing the controls. <InlineCode>doubleTap</InlineCode> takes a
              function, told where the taps were (<InlineCode>start</InlineCode>,{' '}
              <InlineCode>middle</InlineCode>, <InlineCode>end</InlineCode>) and given the event,
              for a like at the finger; <InlineCode>false</InlineCode> leaves two taps as two.
            </li>
            <li>
              <InlineCode>controlsWhilePaused=&#123;false&#125;</InlineCode> lets the controls go
              while it is paused, <InlineCode>playPauseMark=&quot;stay&quot;</InlineCode> rests Play
              in the middle, and <InlineCode>progressLine</InlineCode> is a thin line along the foot
              while the controls are hidden.
            </li>
            <li>
              In a list that swipes, <InlineCode>inView=&quot;play&quot;</InlineCode> plays the one
              in view. Give the next one <InlineCode>preload=&quot;metadata&quot;</InlineCode> and
              those further off <InlineCode>source=&#123;null&#125;</InlineCode>: the file goes and
              the poster is back, and it goes on from its place when its source returns. Leave{' '}
              <InlineCode>volume</InlineCode> out of <InlineCode>keys</InlineCode>, so Up and Down
              go through the list. A video wholly out of sight takes no keys, so as the list goes
              on, move the focus with it:{' '}
              <InlineCode>focus(&#123; preventScroll: true &#125;)</InlineCode> on the player that
              comes.
            </li>
            <li>
              For a scrubber on the player&apos;s edge that the video follows as it is dragged, and
              controls that stay on the picture on a phone, build the player from its parts: see the
              Video player parts page.
            </li>
          </ul>
        </section>
        <section className={SECTION}>
          <h2 id="advertisements" className={HEADING}>
            An advertisement in the same player
          </h2>
          <p className={TEXT}>
            The player has no advertising of its own: your app holds what is on the screen (the
            film, one advertisement of the list, the card after it) and gives the one player other
            props for each. The &ldquo;A film with a break of two advertisements&rdquo; example is
            the whole scene, with its state.
          </p>
          <ul className={LIST}>
            <li>
              <InlineCode>sourceKey</InlineCode> says which video plays. A new key is another video:
              it starts at its own <InlineCode>resumeFrom</InlineCode>, on its own poster, and plays
              on unless the person had paused, its picture turned as{' '}
              <InlineCode>defaultRotation</InlineCode> says. The sound, the speed, the
              captions&apos; language, full screen and the focus stay. A new{' '}
              <InlineCode>source</InlineCode> under the same key is the same video, and keeps its
              place. Use it for the next episode too.
            </li>
            <li>
              Keep the film&apos;s place as the break starts, and give it back as{' '}
              <InlineCode>resumeFrom</InlineCode> with{' '}
              <InlineCode>resumeNote=&#123;false&#125;</InlineCode>, so the film goes on without
              &ldquo;Resumed from&rdquo;. The example reads the element&apos;s own{' '}
              <InlineCode>currentTime</InlineCode> (<InlineCode>videoRef</InlineCode>), which is
              right just after a seek too. The last value <InlineCode>onTimeUpdate</InlineCode> gave
              works as well, since it tells nothing of the change of video.
            </li>
            <li>
              <InlineCode>ranges</InlineCode> starts the break:{' '}
              <InlineCode>onRangeChange(id, true)</InlineCode> is called as the film comes into the
              stretch, by playing or by a seek. Leave the range out once its break has played, since
              coming back into it would start the break again.
            </li>
            <li>
              The advertisement takes <InlineCode>seekable=&#123;false&#125;</InlineCode>,{' '}
              <InlineCode>progressLine</InlineCode> (a thin line while the controls are hidden) and,
              at the foot, a tag in <InlineCode>bottomStart</InlineCode> and a{' '}
              <InlineCode>VideoPlayerSkip</InlineCode> in <InlineCode>bottomEnd</InlineCode>, both{' '}
              <InlineCode>raised</InlineCode>. <InlineCode>after=&#123;5&#125;</InlineCode> keeps
              Skip waiting until five seconds have played; a wait, a pause or a seek doesn&apos;t
              count.
            </li>
            <li>
              It also sets what the person may have changed for the film:{' '}
              <InlineCode>playbackRate=&#123;1&#125;</InlineCode>,{' '}
              <InlineCode>playbackRates=&#123;[1]&#125;</InlineCode>,{' '}
              <InlineCode>holdPlaybackRate=&#123;false&#125;</InlineCode>,{' '}
              <InlineCode>loop=&#123;false&#125;</InlineCode>, no <InlineCode>settings</InlineCode>,{' '}
              <InlineCode>onAutoplayNextChange</InlineCode> or <InlineCode>rotatable</InlineCode>,
              and a <InlineCode>layout</InlineCode> without <InlineCode>pip</InlineCode>. Hold the
              film&apos;s speed and loop in your state throughout (
              <InlineCode>playbackRate</InlineCode> with{' '}
              <InlineCode>onPlaybackRateChange</InlineCode>, <InlineCode>loop</InlineCode> with{' '}
              <InlineCode>onLoopChange</InlineCode>), so the person&apos;s own come back with it.
            </li>
            <li>
              Leave out, or change, what belongs to the film: <InlineCode>onNext</InlineCode>,{' '}
              <InlineCode>onPrevious</InlineCode>, <InlineCode>captions</InlineCode>,{' '}
              <InlineCode>chapters</InlineCode>, <InlineCode>mediaInfo</InlineCode>,{' '}
              <InlineCode>castSource</InlineCode>, and the scrubber&apos;s picture, curve and marks.
            </li>
            <li>
              The card after it is an <InlineCode>overlay</InlineCode> with{' '}
              <InlineCode>blocking: true</InlineCode>: it takes every press, hides the controls and
              turns the keys off, and focus that is in the player moves into it, to what has{' '}
              <InlineCode>data-autofocus</InlineCode>, or to the overlay itself: give that a name (
              <InlineCode>aria-label</InlineCode> or <InlineCode>aria-labelledby</InlineCode>). The
              corners stay over it, for a <InlineCode>VideoPlayerCountdown</InlineCode>, held with{' '}
              <InlineCode>paused</InlineCode> while someone is on the card, and a button that goes
              on. It pauses nothing: call <InlineCode>pause()</InlineCode> of{' '}
              <InlineCode>playerRef</InlineCode> yourself, which doesn&apos;t keep the next video
              from starting. A failure meanwhile is said, and shows once the card has gone. Controls
              you put beside the frame of a player you build go on working.
            </li>
            <li>
              A card taller than the player scrolls. Centre what is in it with{' '}
              <InlineCode>place-content-center-safe</InlineCode>, so its top stays in reach.
            </li>
            <li>
              <InlineCode>onEnded</InlineCode> shows the card, and <InlineCode>onError</InlineCode>{' '}
              goes on to the next, so a file that can&apos;t be loaded never stops the film.
            </li>
            <li>
              <InlineCode>--wm-media-time-slider-played-color</InlineCode> on the player gives the
              scrubber and the thin line a colour of their own while an advertisement plays.
            </li>
            <li>
              In picture-in-picture and a phone&apos;s own full screen the browser draws only the
              video, with its own controls: no tag, no Skip and no card, and the person can seek
              there. <InlineCode>outside</InlineCode> in <InlineCode>useVideoPlayer()</InlineCode>{' '}
              says so.
            </li>
          </ul>
        </section>
        <section className={SECTION}>
          <h2 id="small-player" className={HEADING}>
            A small player that follows the page
          </h2>
          <p className={TEXT}>
            <InlineCode>mini=&quot;scroll&quot;</InlineCode> moves a playing video to a corner of
            the window as less than a quarter of the player is left in view, and back to its place
            at half. It is the same video going on, over the page, whatever the{' '}
            <InlineCode>overflow</InlineCode> or <InlineCode>transform</InlineCode> of the elements
            round the player. With <InlineCode>mini=&#123;true&#125;</InlineCode> a playing video is
            small until you set <InlineCode>false</InlineCode>, or the person sends it back or
            closes it.
          </p>
          <ul className={LIST}>
            <li>
              It has the picture, the captions, Play, a line of how far it is, and three buttons:
              back to the page, to the next corner, and close, which pauses. What stands in a corner
              of the player shows there too with <InlineCode>inMini</InlineCode> (a Skip button).
              Its place in the page stays, empty.
            </li>
            <li>
              Opening it moves no focus. It is away, and the video paused, while a dialog is open or
              the player is <InlineCode>covered</InlineCode>, and it moves to a free corner from the
              library&apos;s open menus and lists. It is never there in full screen, in
              picture-in-picture or while a television plays. There is one to a page: the last video
              to play has it.
            </li>
            <li>
              <InlineCode>miniPlacement</InlineCode> is its corner (
              <InlineCode>bottom-end</InlineCode> by default), with{' '}
              <InlineCode>defaultMiniPlacement</InlineCode> and{' '}
              <InlineCode>onMiniPlacementChange</InlineCode>.{' '}
              <InlineCode>onMiniChange(mini, reason)</InlineCode> says when it opens and closes, and
              why: <InlineCode>scroll</InlineCode>, <InlineCode>play</InlineCode>,{' '}
              <InlineCode>back</InlineCode>, <InlineCode>close</InlineCode>,{' '}
              <InlineCode>fullScreen</InlineCode>, <InlineCode>pictureInPicture</InlineCode>,{' '}
              <InlineCode>cast</InlineCode>, <InlineCode>blocking</InlineCode> or{' '}
              <InlineCode>taken</InlineCode> (by another player of the page).
            </li>
            <li>
              With <InlineCode>inView</InlineCode>, a video in the small player counts as watched,
              so leaving the view doesn&apos;t pause it.
            </li>
          </ul>
          <h3 className="text-title-large text-on-surface">
            What the page&apos;s layout has to do
          </h3>
          <ul className={LIST}>
            <li>
              Keep it clear of your own bars. It stands 16px from the window&apos;s edges, and knows
              nothing of an app bar, a navigation bar or a snackbar. Set{' '}
              <InlineCode>--wm-video-player-mini-inset-bottom</InlineCode>,{' '}
              <InlineCode>--wm-video-player-mini-inset-top</InlineCode> and{' '}
              <InlineCode>--wm-video-player-mini-inset-inline</InlineCode> on the player or any
              ancestor. <InlineCode>--wm-video-player-mini-width</InlineCode> and{' '}
              <InlineCode>--wm-video-player-mini-max-height</InlineCode> are its size.
            </li>
            <li>
              To go on from page to page, put the player in a layout that stays as the page changes:
              in Next.js, a <InlineCode>layout.tsx</InlineCode> round the pages, not a{' '}
              <InlineCode>page.tsx</InlineCode>. A player inside a page ends with it. A new{' '}
              <InlineCode>key</InlineCode> on the player, or on anything round it, ends it too: use{' '}
              <InlineCode>sourceKey</InlineCode> for another video.
            </li>
            <li>
              Keep its place laid out on the other pages too. A place that is not drawn at all (
              <InlineCode>display: none</InlineCode>, a hidden tab) takes the small player away.
              Give the element round it no height and hide what runs over (
              <InlineCode>h-0 overflow-hidden</InlineCode>), as the &ldquo;From page to page&rdquo;
              example does, and hide it fully only when nothing plays.
            </li>
            <li>
              On those pages set <InlineCode>mini=&#123;true&#125;</InlineCode>, and go to the
              video&apos;s page when <InlineCode>onMiniChange</InlineCode> says{' '}
              <InlineCode>back</InlineCode>, since that is where its place is.
            </li>
            <li>
              An overlay of your own that isn&apos;t built on the library&apos;s (a menu, a sheet)
              lies under the small player, which is in the browser&apos;s top layer. Count it with
              the core&apos;s <InlineCode>useOpenSurface</InlineCode> (
              <InlineCode>@windmorph/react/primitives</InlineCode>), so the small player keeps clear
              of it.
            </li>
          </ul>
        </section>
        <section className={SECTION}>
          <h2 id="television" className={HEADING}>
            Playing on a television
          </h2>
          <p className={TEXT}>
            Whether a video can play on a television depends on the browser, the device and the
            video, so treat it as an extra and never as the only way to a larger picture. Browsers
            have their own picker of devices: AirPlay in Safari, Remote Playback in browsers built
            on Chromium. Others have none, and the control isn&apos;t there. Try it with the
            browsers and devices your readers have.
          </p>
          <ul className={LIST}>
            <li>
              Name <InlineCode>cast</InlineCode> in <InlineCode>layout</InlineCode> for the control.
              It shows only while the browser finds a device that can play the video, or won&apos;t
              say; a press opens the browser&apos;s picker, and a press while it plays there opens
              it again, to stop or for another device. Where the bar has no room, it is one of the
              first controls to fold into Settings.
            </li>
            <li>
              Meanwhile the poster shows here with &ldquo;Playing on a television&rdquo;, and the
              controls and keys drive the television. The television shows the video alone: your
              corners, overlay and panel stay on this screen. <InlineCode>remote</InlineCode> in{' '}
              <InlineCode>useVideoPlayer()</InlineCode> says <InlineCode>disconnected</InlineCode>,{' '}
              <InlineCode>connecting</InlineCode> or <InlineCode>connected</InlineCode>. As the
              television lets go, the video goes on from there, here.
            </li>
            <li>
              A file goes to the device as it is, if its address can be reached from there: the
              device fetches it by itself, without the page&apos;s cookies or headers.
            </li>
            <li>
              A stream an engine drives can&apos;t be handed over by itself. Give{' '}
              <InlineCode>castSource</InlineCode>, an address of the same video that the device can
              fetch by itself: a full, public address or one signed in its own words, with no need
              of the page&apos;s cookies or headers, that lasts for the whole video, in a format the
              device plays. Without one, a stream has no such control.
            </li>
            <li>
              In Safari, <InlineCode>castSource</InlineCode> stands in a second{' '}
              <InlineCode>&lt;source&gt;</InlineCode> beside the engine&apos;s. The engine has to
              leave room for it: have your streaming library add its stream as a{' '}
              <InlineCode>&lt;source&gt;</InlineCode> element in the{' '}
              <InlineCode>&lt;video&gt;</InlineCode>, not set the element&apos;s{' '}
              <InlineCode>src</InlineCode>. With an <InlineCode>src</InlineCode> set there is no
              control in Safari. Also leave remote playback allowed on the element (
              <InlineCode>disableRemotePlayback</InlineCode> off), which a library may turn off for
              its kind of stream: look in its documentation for the setting that does each of these.
            </li>
            <li>
              The engine is detached while the television plays and attached again on the way back,
              so <InlineCode>attach</InlineCode> and what it returns must work more than once.
            </li>
            <li>
              With a new <InlineCode>sourceKey</InlineCode>, give the next video&apos;s{' '}
              <InlineCode>castSource</InlineCode> too.
            </li>
          </ul>
          <h3 className="text-title-large text-on-surface">A casting kit of your own</h3>
          <ul className={LIST}>
            <li>
              An app that has a casting kit gives <InlineCode>castState</InlineCode>: what the kit
              says (<InlineCode>state</InlineCode>, <InlineCode>device</InlineCode>,{' '}
              <InlineCode>playing</InlineCode>, <InlineCode>time</InlineCode>,{' '}
              <InlineCode>duration</InlineCode>, <InlineCode>volume</InlineCode>,{' '}
              <InlineCode>muted</InlineCode>) and its functions (<InlineCode>play</InlineCode>,{' '}
              <InlineCode>pause</InlineCode>, <InlineCode>seek</InlineCode>,{' '}
              <InlineCode>setVolume</InlineCode>, <InlineCode>setMuted</InlineCode>). While{' '}
              <InlineCode>state</InlineCode> is <InlineCode>connected</InlineCode>, the video here
              is paused, and every control, key and action of <InlineCode>playerRef</InlineCode>{' '}
              goes to those functions. The button is yours, in <InlineCode>controls</InlineCode>.
            </li>
            <li>
              Give each change back at once, as with any controlled value: the television&apos;s own
              word can take a second. With a new <InlineCode>sourceKey</InlineCode>, give 0 for{' '}
              <InlineCode>time</InlineCode> and <InlineCode>duration</InlineCode> until the kit
              tells of that video.
            </li>
            <li>
              <InlineCode>setRate</InlineCode> and <InlineCode>setCaptionsLang</InlineCode> are
              optional. Without them the player offers no speed and no captions while the television
              plays; with them, give <InlineCode>rate</InlineCode> and{' '}
              <InlineCode>captionsLang</InlineCode> as they are there.{' '}
              <InlineCode>ended</InlineCode> says the video is over, for Replay and your{' '}
              <InlineCode>onEnded</InlineCode>.
            </li>
            <li>
              For a button of your own over the browser&apos;s picker, use{' '}
              <InlineCode>useVideoPlayerCast()</InlineCode> inside the player:{' '}
              <InlineCode>available</InlineCode>, <InlineCode>remote</InlineCode>, and{' '}
              <InlineCode>open()</InlineCode>, which works only in a press or key handler.
            </li>
          </ul>
        </section>
        <section className={SECTION}>
          <h2 id="the-source" className={HEADING}>
            The source
          </h2>
          <p className={TEXT}>
            <InlineCode>source</InlineCode> is a URL the browser plays itself, or an engine&apos;s{' '}
            <InlineCode>&#123; attach(video) &#125;</InlineCode> returning what detaches it, called
            at the moment playback is first asked for (with <InlineCode>preload</InlineCode>,
            before). The player reads only the media element&apos;s standard state and events, so
            any streaming library fits behind <InlineCode>attach</InlineCode>, and none is a
            dependency. <InlineCode>videoRef</InlineCode> hands you the element, and{' '}
            <InlineCode>videoProps</InlineCode> passes attributes such as{' '}
            <InlineCode>crossOrigin</InlineCode>.
          </p>
          <p className={TEXT}>
            <InlineCode>source=&#123;null&#125;</InlineCode> is a player with no video for now: its
            poster shows, and a Play pressed meanwhile is remembered. Use it for players far out of
            view in a long feed, since a paused video keeps its connection to the server. For
            another video in the same player, give <InlineCode>sourceKey</InlineCode> a new value.
          </p>
          <p className={TEXT}>
            If the video should also play on a television, have the engine add its stream as a{' '}
            <InlineCode>&lt;source&gt;</InlineCode> element rather than set the element&apos;s{' '}
            <InlineCode>src</InlineCode>, and give <InlineCode>castSource</InlineCode>.
          </p>
        </section>
        <section className={SECTION}>
          <h2 id="parts" className={HEADING}>
            Parts and hooks
          </h2>
          <ul className={LIST}>
            <li>
              <InlineCode>VideoPlayerControl</InlineCode>: a button on the bar in the player&apos;s
              look, with a tooltip above it; <InlineCode>shortcut</InlineCode> shows a key in the
              tooltip and gives it as <InlineCode>aria-keyshortcuts</InlineCode>;{' '}
              <InlineCode>toggle</InlineCode> makes it an on and off control (
              <InlineCode>selected</InlineCode>, <InlineCode>onSelectedChange</InlineCode>,{' '}
              <InlineCode>selectedIcon</InlineCode>, <InlineCode>defaultSelected</InlineCode>);{' '}
              <InlineCode>badge</InlineCode> puts a mark over its icon, hidden from assistive tech.{' '}
              <InlineCode>children</InlineCode> are words on it, beside the icon or alone, cut to
              one line; <InlineCode>preview</InlineCode> is a card over it;{' '}
              <InlineCode>panel</InlineCode> has it open a panel. Its <InlineCode>icon</InlineCode>{' '}
              can be a function, told whether it is <InlineCode>selected</InlineCode> and its panel{' '}
              <InlineCode>open</InlineCode>. Its shortcut works while focus is anywhere in the
              player. Pass yours in <InlineCode>controls</InlineCode>.
            </li>
            <li>
              <InlineCode>VideoPlayerControlGroup</InlineCode>, a see-through container of controls,
              in a column with <InlineCode>orientation=&quot;vertical&quot;</InlineCode>;{' '}
              <InlineCode>VideoPlayerVolume</InlineCode>, the mute button with its thin slider; and{' '}
              <InlineCode>VideoPlayerNotice</InlineCode>, a notice over the frame, also for a frame
              shown without a player (&ldquo;Still processing&rdquo;).
            </li>
            <li>
              <InlineCode>VideoPlayerSkip</InlineCode>, a button for a corner that can wait until
              some of the video has played (<InlineCode>after</InlineCode>), and{' '}
              <InlineCode>VideoPlayerCountdown</InlineCode>, a small round timer that calls{' '}
              <InlineCode>onEnd</InlineCode>. It goes by the clock: over a video that plays on, give
              it <InlineCode>paused=&#123;!playing&#125;</InlineCode>.
            </li>
            <li>
              <InlineCode>useVideoPlayer()</InlineCode>, inside the player: its state (playing,
              time, length, what has loaded, volume, speed, the speed held, loop, rotation,
              Autoplay, captions and their look, theater, full screen, picture-in-picture, the small
              player, a television, the chapter, the ranges, whether the controls show, and its
              width class: <InlineCode>compact</InlineCode> under 30rem,{' '}
              <InlineCode>medium</InlineCode> to 42rem, <InlineCode>expanded</InlineCode> beyond)
              and actions (<InlineCode>play</InlineCode>, <InlineCode>pause</InlineCode>,{' '}
              <InlineCode>seek</InlineCode>, <InlineCode>setVolume</InlineCode>,{' '}
              <InlineCode>setRate</InlineCode>…), for a control of your own.
            </li>
            <li>
              <InlineCode>useVideoPlayerState(selector)</InlineCode> gives one thing of that state,
              and draws again only when it changes:{' '}
              <InlineCode>useVideoPlayerState((player) =&gt; player.chapter?.title)</InlineCode>.
              Prefer it, since <InlineCode>useVideoPlayer()</InlineCode> draws at each step of the
              time.
            </li>
            <li>
              <InlineCode>useVideoPlayerCast()</InlineCode>, inside the player: the browser&apos;s
              picker of televisions, for a button of your own.
            </li>
            <li>
              <InlineCode>MediaSlider</InlineCode>: the thin value slider the volume and the
              settings&apos; speed use, in the same look as the scrubber, for a value of your own
              over a picture.
            </li>
          </ul>
          <p className={TEXT}>
            For a player arranged in another way than <InlineCode>layout</InlineCode> and the slots
            allow, the player&apos;s own parts are components too: see{' '}
            <IntentLink href="/components/video-player-parts" className="text-primary underline">
              Video player parts
            </IntentLink>
            .
          </p>
        </section>
      </>
    ),
    api: (
      <section className={SECTION}>
        <h2 id="theming-and-tokens" className={HEADING}>
          Theming &amp; tokens
        </h2>
        <p className={TEXT}>
          The controls are in a dark scope over the picture in every theme. Their colours,
          see-through fill, blur, state layers and the two-tone focus ring are the shared{' '}
          <InlineCode>--wm-on-media-*</InlineCode> tokens below, which the settings panel and the
          side arrows of <InlineCode>FeaturedCarousel</InlineCode> and{' '}
          <InlineCode>Shelf</InlineCode> read too, so one override reaches all of them. Under
          reduced transparency, or without <InlineCode>backdrop-filter</InlineCode>, the fill is the
          fallback colour without the blur. The player&apos;s own{' '}
          <InlineCode>--wm-video-player-*</InlineCode> tokens set its sizes, insets and timing; its
          scrubber&apos;s sizes and track colours are{' '}
          <InlineCode>--wm-video-player-scrubber-*</InlineCode>, and its played colour, handle
          colour, time pill and marks the slider&apos;s own{' '}
          <InlineCode>--wm-media-time-slider-*</InlineCode>. <InlineCode>className</InlineCode> goes
          on the frame (its size and corners); style each part with{' '}
          <InlineCode>classNames</InlineCode>: <CodeList names={SLOTS} />.
        </p>
        <TokenTable set={videoPlayerTokenSet} caption="VideoPlayer tokens" />
        <TokenTable set={videoPlayerPanelTokenSet} caption="VideoPlayer panel tokens" />
        <TokenTable set={videoPlayerMiniTokenSet} caption="VideoPlayer small player tokens" />
        <TokenTable set={videoPlayerProgressTokenSet} caption="VideoPlayer progress line tokens" />
        <TokenTable set={videoPlayerCountdownTokenSet} caption="VideoPlayerCountdown tokens" />
        <TokenTable set={onMediaTokenSet} caption="On-media tokens (shared)" />
        <TokenTable set={mediaSliderTokenSet} caption="MediaSlider tokens" />
      </section>
    ),
  };
}
