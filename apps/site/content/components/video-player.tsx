import type { ComponentDoc } from './doc';
import { mediaSliderTokenSet, onMediaTokenSet, videoPlayerTokenSet } from '@windmorph/react-pro';
import { TokenTable } from '../../components/token-table';
import { InlineCode } from '../../components/inline-code';
import { CodeList, exampleSection } from './example-list';

const TEXT = 'text-body-large text-on-surface-variant';
const LIST = `flex flex-col gap-2 ps-5 ${TEXT} [&>li]:list-disc`;
const HEADING = 'text-headline-small text-on-surface';
const SECTION = 'flex flex-col gap-3';

const SLOTS = [
  'root',
  'video',
  'poster',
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
  'topBar',
  'middleControls',
  'topEnd',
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
              poster at once.
            </li>
            <li>
              Loading and buffering keep the picture and show the waiting mark after 500ms, in the
              on-media ink (<InlineCode>icons.loading</InlineCode> replaces it). With Play in the
              middle by <InlineCode>layout</InlineCode>, Play wears the mark instead and stays
              pressable. Paused, the controls stay; playing, they go after 2.6 seconds without the
              pointer moving, unless it rests on a bar or the scrubber.
            </li>
            <li>
              Ended shows Replay in the middle and on the bar, or your{' '}
              <InlineCode>ended</InlineCode> content in the middle with Replay on the bar.
            </li>
            <li>
              Failed shows &ldquo;Couldn&apos;t load video&rdquo; with Try again, which reloads and
              plays from the same place, as Play and K do. Offline while buffering, it says so and
              carries on when the connection is back, also when it failed meanwhile; a video that
              was paused stays paused. Both are said at once.
            </li>
            <li>
              Where the browser won&apos;t start a video with sound by itself, it starts muted with
              &ldquo;Turn sound on&rdquo; at the top start. Given{' '}
              <InlineCode>resumeFrom</InlineCode>, it starts there and says &ldquo;Resumed from
              12:34&rdquo; with Start over, until 8 seconds have played. Before it plays, the time
              and the scrubber stand there too. A place chosen before the video has loaded wins over
              it, and a skip pressed then counts from it.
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
              <InlineCode>data-fullscreen</InlineCode>, <InlineCode>data-pip</InlineCode> and{' '}
              <InlineCode>data-settings-open</InlineCode>.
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
              scrubber or the volume is dragged, and while the video isn&apos;t playing. Hidden,
              they stay in the tab order, and focus arriving by keyboard shows them.
            </li>
            <li>
              A mouse click on the picture plays or pauses; a double click toggles full screen.
            </li>
            <li>
              A tap shows the controls, or hides them over a playing video. Two taps within 300ms on
              the left third go back 10 seconds, on the right third forward 10, with a mark at that
              side.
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
              the browser has it, from a 30rem player. A button the browser can&apos;t do keeps its
              place, invisible, so nothing under the pointer moves.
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
              first. In picture-in-picture and a phone&apos;s own full screen the browser draws the
              chosen track.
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
              into Settings, least important first (Rotate, Autoplay, Theater mode,
              Picture-in-picture, your own <InlineCode>controls</InlineCode>, Previous, Next,
              Captions, Mute, then the time), keeping Play, Settings and Full screen to the last, so
              every control stays reachable down to 160px. A folded control is a row with the same
              state, words and keys; a Settings button shows whenever something is folded, with only
              the folded rows when you gave no <InlineCode>settings</InlineCode>.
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
              <InlineCode>foot</InlineCode>&apos;s bar, each with a <InlineCode>start</InlineCode>{' '}
              and an <InlineCode>end</InlineCode>, and the <InlineCode>middle</InlineCode> of the
              picture. Each is a list of groups, and a group is one container, its controls in your
              order: <InlineCode>playPause</InlineCode>, <InlineCode>previous</InlineCode>,{' '}
              <InlineCode>next</InlineCode>, <InlineCode>volume</InlineCode>,{' '}
              <InlineCode>time</InlineCode>, <InlineCode>rotate</InlineCode>,{' '}
              <InlineCode>autoplay</InlineCode>, <InlineCode>captions</InlineCode>,{' '}
              <InlineCode>settings</InlineCode>, <InlineCode>pip</InlineCode>,{' '}
              <InlineCode>theater</InlineCode>, <InlineCode>fullScreen</InlineCode>, and your own:
              give <InlineCode>controls</InlineCode> as an object and place each entry by its key. A
              side of the foot you leave out keeps its usual groups, less what you placed elsewhere;
              your controls and Settings are never lost, and Autoplay and Rotate go to the settings
              when no place names them. Under a failure or the <InlineCode>ended</InlineCode> slot
              the middle&apos;s controls stand at the foot. For a control that isn&apos;t always
              there, keep its name with nothing to draw (
              <InlineCode>{'{ share: canShare && <Share /> }'}</InlineCode>): it leaves no gap. In
              development the player warns of a name it doesn&apos;t know, and of one of yours that
              is its own. With nothing set the player is as before. The top bar and the middle show
              and hide with the foot&apos;s bar, keys work wherever a control sits, Tab goes top,
              middle, foot, and the settings open from wherever their button is. A group whose
              controls have all folded leaves no gap.
            </li>
            <li>
              <InlineCode>onPrevious</InlineCode> adds Previous before Next (Shift+P); it folds into
              the settings just before Next does.
            </li>
            <li>
              <InlineCode>topEnd</InlineCode> holds something you show at a moment you choose, also
              while the controls are hidden (a teaser pill): under the top bar&apos;s controls,
              never over the top start corner&apos;s &quot;Turn sound on&quot; and resumed note, and
              gone while the <InlineCode>ended</InlineCode> slot shows. Showing it doesn&apos;t show
              the controls or move focus; when it goes holding focus, focus moves to Play. The class{' '}
              <InlineCode>wm-on-media-container</InlineCode> gives the pill the controls&apos; own
              container and content colour. <InlineCode>bottomEnd</InlineCode> holds a logo above
              the bar, moving down into the corner as the controls go;{' '}
              <InlineCode>bottomEndHides</InlineCode> makes it go with them, and{' '}
              <InlineCode>bottomEndPressable</InlineCode> lets it take presses (a link). Captions
              keep clear of it.
            </li>
            <li>
              <InlineCode>look=&quot;scrim&quot;</InlineCode> draws bare controls over a gradient at
              the foot, in place of a see-through container per group (
              <InlineCode>grouped</InlineCode>, the default).
            </li>
            <li>
              <InlineCode>labels.back</InlineCode> and <InlineCode>labels.forward</InlineCode> get
              the seconds as written and as a number, for a language&apos;s plural:{' '}
              <InlineCode>{'(seconds, count) => …'}</InlineCode>.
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
              on unless the person had paused. The sound, the speed, the captions&apos; language,
              full screen and the focus stay. A new <InlineCode>source</InlineCode> under the same
              key is the same video, and keeps its place. Use it for the next episode too.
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
              <InlineCode>data-autofocus</InlineCode>. The corners stay over it, for a{' '}
              <InlineCode>VideoPlayerCountdown</InlineCode> and a button that goes on. It pauses
              nothing: call <InlineCode>pause()</InlineCode> of <InlineCode>playerRef</InlineCode>{' '}
              yourself, which doesn&apos;t keep the next video from starting.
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
              plays.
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
            at the moment playback is first asked for. The player reads only the media
            element&apos;s standard state and events, so any streaming library fits behind{' '}
            <InlineCode>attach</InlineCode>, and none is a dependency.{' '}
            <InlineCode>videoRef</InlineCode> hands you the element, and{' '}
            <InlineCode>videoProps</InlineCode> passes attributes such as{' '}
            <InlineCode>crossOrigin</InlineCode>.
          </p>
        </section>
        <section className={SECTION}>
          <h2 id="parts" className={HEADING}>
            Parts
          </h2>
          <ul className={LIST}>
            <li>
              <InlineCode>VideoPlayerControl</InlineCode>: a button on the bar in the player&apos;s
              look, with a tooltip above it; <InlineCode>shortcut</InlineCode> shows a key in the
              tooltip and gives it as <InlineCode>aria-keyshortcuts</InlineCode>;{' '}
              <InlineCode>toggle</InlineCode> makes it an on and off control (
              <InlineCode>selected</InlineCode>, <InlineCode>onSelectedChange</InlineCode>,{' '}
              <InlineCode>selectedIcon</InlineCode>, <InlineCode>defaultSelected</InlineCode>);{' '}
              <InlineCode>badge</InlineCode> puts a mark over its icon, hidden from assistive tech.
              Its shortcut works while focus is anywhere in the player. Pass yours in{' '}
              <InlineCode>controls</InlineCode>.
            </li>
            <li>
              <InlineCode>VideoPlayerControlGroup</InlineCode>, a see-through container of controls;{' '}
              <InlineCode>VideoPlayerVolume</InlineCode>, the mute button with its thin slider; and{' '}
              <InlineCode>VideoPlayerNotice</InlineCode>, a notice over the frame, also for a frame
              shown without a player (&ldquo;Still processing&rdquo;).
            </li>
            <li>
              <InlineCode>useVideoPlayer()</InlineCode>, inside the player: its state (playing,
              time, length, what has loaded, volume, speed, loop, rotation, Autoplay, captions,
              theater, full screen, picture-in-picture, and its width class:{' '}
              <InlineCode>compact</InlineCode> under 30rem, <InlineCode>medium</InlineCode> to
              42rem, <InlineCode>expanded</InlineCode> beyond) and actions (
              <InlineCode>play</InlineCode>, <InlineCode>pause</InlineCode>,{' '}
              <InlineCode>seek</InlineCode>, <InlineCode>setVolume</InlineCode>,{' '}
              <InlineCode>setRate</InlineCode>…), for a control of your own.
            </li>
            <li>
              <InlineCode>MediaSlider</InlineCode>: the thin value slider the volume and the
              settings&apos; speed use, in the same look as the scrubber, for a value of your own
              over a picture.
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
          The controls are in a dark scope over the picture in every theme. Their colours,
          see-through fill, blur, state layers and the two-tone focus ring are the shared{' '}
          <InlineCode>--wm-on-media-*</InlineCode> tokens below, which the settings panel and the
          side arrows of <InlineCode>FeaturedCarousel</InlineCode> and{' '}
          <InlineCode>Shelf</InlineCode> read too, so one override reaches all of them. Under
          reduced transparency, or without <InlineCode>backdrop-filter</InlineCode>, the fill is the
          fallback colour without the blur. The player&apos;s own{' '}
          <InlineCode>--wm-video-player-*</InlineCode> tokens set its sizes, insets and timing; its
          scrubber takes the <InlineCode>--wm-media-time-slider-*</InlineCode> tokens.{' '}
          <InlineCode>className</InlineCode> goes on the frame (its size and corners); style each
          part with <InlineCode>classNames</InlineCode>: <CodeList names={SLOTS} />.
        </p>
        <TokenTable set={videoPlayerTokenSet} caption="VideoPlayer tokens" />
        <TokenTable set={onMediaTokenSet} caption="On-media tokens (shared)" />
        <TokenTable set={mediaSliderTokenSet} caption="MediaSlider tokens" />
      </section>
    ),
  };
}
