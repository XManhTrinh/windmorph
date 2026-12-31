import type { ComponentDoc } from './doc';
import { mediaViewerTokenSet } from '@windmorph/react-pro';
import { TokenTable } from '../../components/token-table';
import { ExampleViewer } from '../../components/example-viewer';
import { readExampleSource } from '../../lib/example-source';
import { highlightSource } from '../../lib/highlight';
import { InlineCode } from '../../components/inline-code';
import { lazyExample } from '../../lib/lazy-example';

const MediaViewerActions = lazyExample('media-viewer/media-viewer-actions', 'MediaViewerActions');
const MediaViewerGallery = lazyExample('media-viewer/media-viewer-gallery', 'MediaViewerGallery');
const MediaViewerLoop = lazyExample('media-viewer/media-viewer-loop', 'MediaViewerLoop');
const MediaViewerVideos = lazyExample('media-viewer/media-viewer-videos', 'MediaViewerVideos');

/** Media viewer page body: purpose, examples, gestures and theming. */
export async function MediaViewerBody(): Promise<ComponentDoc> {
  const [gallery, videos, loop, actions] = await Promise.all([
    readExampleSource('media-viewer/media-viewer-gallery.tsx'),
    readExampleSource('media-viewer/media-viewer-videos.tsx'),
    readExampleSource('media-viewer/media-viewer-loop.tsx'),
    readExampleSource('media-viewer/media-viewer-actions.tsx'),
  ]);
  const [galleryHtml, videosHtml, loopHtml, actionsHtml] = await Promise.all([
    highlightSource(gallery),
    highlightSource(videos),
    highlightSource(loop),
    highlightSource(actions),
  ]);

  return {
    overview: (
      <>
        <section className="flex flex-col gap-6">
          <h2 id="examples" className="text-headline-small text-on-surface">
            Examples
          </h2>
          <ExampleViewer
            title="Opened from thumbnails"
            code={gallery}
            html={galleryHtml}
            fileName="media-viewer-gallery.tsx"
          >
            <MediaViewerGallery />
          </ExampleViewer>
          <ExampleViewer
            title="Photos and videos"
            code={videos}
            html={videosHtml}
            fileName="media-viewer-videos.tsx"
          >
            <MediaViewerVideos />
          </ExampleViewer>
          <ExampleViewer
            title="Round and round, with two zoom buttons"
            code={loop}
            html={loopHtml}
            fileName="media-viewer-loop.tsx"
          >
            <MediaViewerLoop />
          </ExampleViewer>
          <ExampleViewer
            title="Translated, with an action menu"
            code={actions}
            html={actionsHtml}
            fileName="media-viewer-actions.tsx"
          >
            <MediaViewerActions />
          </ExampleViewer>
        </section>
      </>
    ),
    guidelines: (
      <>
        <section className="flex flex-col gap-3">
          <h2 id="purpose" className="text-headline-small text-on-surface">
            Purpose
          </h2>
          <p className="text-body-large text-on-surface-variant">
            A media viewer shows a set of photos and videos full screen: it opens on the item that
            was tapped, moves between them, zooms photos, plays videos, and shows each one&apos;s
            caption and its place in the set (&quot;2 / 7&quot;). Use it wherever photos and videos
            are shown as thumbnails: posts, listings, profiles and catalogues. It is{' '}
            <strong className="text-on-surface">not an M3 component</strong>, so it comes from{' '}
            <InlineCode>@windmorph/react-pro</InlineCode>.
          </p>
          <p className="text-body-large text-on-surface-variant">
            Control it with <InlineCode>open</InlineCode> and <InlineCode>index</InlineCode> (or
            leave them uncontrolled with <InlineCode>defaultOpen</InlineCode> and{' '}
            <InlineCode>defaultIndex</InlineCode>), name it with <InlineCode>aria-label</InlineCode>
            , and pass every word through <InlineCode>labels</InlineCode> from your translations.{' '}
            <InlineCode>actions</InlineCode> adds controls to the top bar, such as a menu with
            &quot;Open post&quot;. Pass the thumbnail that was tapped as{' '}
            <InlineCode>origin</InlineCode>, and the viewer grows out of it and shrinks back into
            it, the M3 container transform; keep it on the open photo&apos;s thumbnail as the viewer
            moves, so it closes into the right one.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 id="room" className="text-headline-small text-on-surface">
            The photo and its controls
          </h2>
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              The photo has the window. On a phone, and in a window below 480px high, it takes the
              whole height, and the top bar and the caption lie over it on a dark shade. Wider
              windows keep room above and below it, and from 840px at its sides too, where Previous
              and Next stand. Every photo of a set has the same room, whatever its caption, so none
              changes size from one to the next. A video stays between the bar and the caption,
              unless the app gives it the window (Videos, below).
            </li>
            <li>
              The top bar, the arrows and the caption leave the photo alone. With a mouse they fade
              after 3 seconds without a move and come back with the next move or a key; on a touch
              screen one tap on the photo puts them away or brings them back; on a video they go and
              come with the player&apos;s own controls. They stay while the pointer or the
              keyboard&apos;s focus is on one of them, or a menu of theirs is open.{' '}
              <InlineCode>{'controlsHide="never"'}</InlineCode> keeps them there.
            </li>
            <li>
              The top bar shows a short count, &quot;4 / 32&quot; (
              <InlineCode>labels.count</InlineCode>), in the middle, or beside Close where your{' '}
              <InlineCode>actions</InlineCode> leave no room for it there. A screen reader hears it
              in words, &quot;Photo 4 of 32&quot; (<InlineCode>labels.position</InlineCode>). A{' '}
              <InlineCode>position</InlineCode> of your own is shown too, unless you give{' '}
              <InlineCode>count</InlineCode>.
            </li>
            <li>
              At the first and the last item the arrow that leads nowhere stays, grayed.{' '}
              <InlineCode>{"arrows={{ ends: 'hide' }}"}</InlineCode> takes it away, and{' '}
              <InlineCode>loop</InlineCode> goes on from the last item to the first, and back.
            </li>
            <li>
              One zoom button zooms to twice the size and back.{' '}
              <InlineCode>{'zoomControl="pair"'}</InlineCode> shows Zoom in and Zoom out, up to four
              times, and <InlineCode>{'"none"'}</InlineCode> leaves zooming to the gestures and the
              keys.
            </li>
            <li>
              A caption is cut to two lines, or to one in a window below 480px high; a press opens
              it over the photo. An item with no <InlineCode>caption</InlineCode> shows its{' '}
              <InlineCode>alt</InlineCode> there, and{' '}
              <InlineCode>{'captionFallback="none"'}</InlineCode> shows nothing. Where nothing in
              the set shows a caption, no room is kept for one.
            </li>
          </ul>
        </section>

        <section className="flex flex-col gap-3">
          <h2 id="videos" className="text-headline-small text-on-surface">
            Videos
          </h2>
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              <InlineCode>items</InlineCode> takes <InlineCode>MediaViewerMedia</InlineCode>: a
              photo (<InlineCode>MediaViewerItem</InlineCode>, also named{' '}
              <InlineCode>MediaViewerPhoto</InlineCode>) or a video (
              <InlineCode>MediaViewerVideo</InlineCode>, with{' '}
              <InlineCode>{"kind: 'video'"}</InlineCode>
              ). A video takes the player&apos;s own names: <InlineCode>source</InlineCode> (a URL,
              or an engine&apos;s <InlineCode>{'{ attach(video) }'}</InlineCode>),{' '}
              <InlineCode>poster</InlineCode>, <InlineCode>captions</InlineCode> (subtitle tracks;
              not <InlineCode>caption</InlineCode>, the description under the slide),{' '}
              <InlineCode>duration</InlineCode> and <InlineCode>resumeFrom</InlineCode>, with its{' '}
              <InlineCode>width</InlineCode> and <InlineCode>height</InlineCode> so its box is laid
              out before it loads.
            </li>
            <li>
              Videos play in Pro&apos;s <InlineCode>VideoPlayer</InlineCode>, one at a time: only
              the open item holds a player, and the items beside it show their poster with a play
              mark. The video the viewer opens on starts by itself (
              <InlineCode>autoPlay</InlineCode>, on by default), muted where the browser insists,
              with &quot;Turn sound on&quot;; one reached by a swipe or a key waits on its poster,
              and under reduced motion none starts by itself. Leaving a video pauses it, and coming
              back starts where it was left, or over once it ended.
            </li>
            <li>
              <InlineCode>playerProps</InlineCode> sets the player for every video (
              <InlineCode>settings</InlineCode>, <InlineCode>controls</InlineCode>,{' '}
              <InlineCode>chapters</InlineCode>, <InlineCode>labels</InlineCode>,{' '}
              <InlineCode>icons</InlineCode>, <InlineCode>look</InlineCode>,{' '}
              <InlineCode>playbackRates</InlineCode>, <InlineCode>holdPlaybackRate</InlineCode>,{' '}
              <InlineCode>captionsLook</InlineCode>, <InlineCode>timeDisplay</InlineCode>,{' '}
              <InlineCode>scrubberPreview</InlineCode>, <InlineCode>mediaInfo</InlineCode>,{' '}
              <InlineCode>shortcutsList</InlineCode>, <InlineCode>videoProps</InlineCode>,{' '}
              <InlineCode>classNames</InlineCode> and the play, pause, end and error callbacks), or
              pass a function of the video to give each its own: its chapters, its pictures on the
              scrubber and its <InlineCode>mediaInfo</InlineCode> belong to one video. The viewer
              has a frame of its own, so a video in it has no small player, no television and no
              fill of the screen.
            </li>
            <li>
              A video stands between the top bar and the caption.{' '}
              <InlineCode>{'videoFit="window"'}</InlineCode> gives it the whole window, as large as
              its shape goes: the bar, the arrows and the caption then lie over it and leave with
              the player&apos;s controls, which stand clear of them, as the subtitles do.
            </li>
            <li>
              The video code loads only when the items hold a video, and the player only once a
              video is open or beside it, so a viewer of photos alone grows by under a kilobyte.
              Until the player is in, the slide shows the poster with Play (a press is remembered
              and starts the video once it arrives), then a loading indicator; if it can&apos;t be
              loaded, the slide says so (<InlineCode>labels.videoError</InlineCode>) with Try again.
            </li>
            <li>
              In a set with a video, the position is read as &quot;2 of 4&quot; and a video&apos;s
              slide is named &quot;Video: …&quot; (<InlineCode>labels.video</InlineCode>), since
              &quot;Video 2 of 4&quot; would read as one of four videos;{' '}
              <InlineCode>labels.position</InlineCode> is handed the open item&apos;s kind as a
              third argument. Previous, Next and the description button drop the word
              &quot;photo&quot; there too. Your <InlineCode>labels</InlineCode> always win.
            </li>
          </ul>
        </section>

        <section className="flex flex-col gap-3">
          <h2 id="gestures" className="text-headline-small text-on-surface">
            Gestures
          </h2>
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              Swipe or drag sideways to move between photos: the photo follows the pointer, then
              slides to its place and stops there. A quick flick is enough, and past the first or
              last photo the drag resists. It may start on Previous or Next too, and a finger&apos;s
              swipe on the caption: a press that stays in place still presses them.
            </li>
            <li>
              Two fingers sideways on a trackpad do the same. One swipe moves one item, however long
              it glides on, and it is never the browser&apos;s Back. So does a mouse wheel turned
              sideways, or with Shift.
            </li>
            <li>
              Double-tap or double-click to zoom to 2×; pinch, or use Ctrl or ⌘ with the wheel (one
              step a notch; a trackpad pinch follows smoothly), for up to 4×. Dragging a zoomed
              photo pans it, and the wheel pans it too.
            </li>
            <li>Swipe down on touch to close.</li>
            <li>
              On a video, a press on the player&apos;s controls is the player&apos;s, a tap on the
              picture shows its controls or plays and pauses, and a swipe that starts on the picture
              still moves between items or closes. A tap beside the picture brings every control or
              puts it away. Videos don&apos;t zoom: the zoom button goes and double-tap, pinch and
              the zoom keys do nothing there.
            </li>
            <li>
              The two photos on each side are loaded ahead (a video beside the open item shows its
              poster). Each photo needs its <InlineCode>width</InlineCode> and{' '}
              <InlineCode>height</InlineCode> (both required), so it&apos;s laid out before it
              loads, and a <InlineCode>srcSet</InlineCode> for sharp zooming on large screens.
            </li>
          </ul>
        </section>
      </>
    ),
    api: (
      <>
        <section className="flex flex-col gap-3">
          <h2 id="theming" className="text-headline-small text-on-surface">
            Theming
          </h2>
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              It is the core&apos;s full-screen <InlineCode>Dialog</InlineCode> (role{' '}
              <InlineCode>dialog</InlineCode>), so it takes the dialog&apos;s focus handling, Escape
              and motion: without an <InlineCode>origin</InlineCode> it slides up and fades in as a
              full-screen dialog does; with one it grows out of it. Its panel joins the core
              dialog&apos;s tokens (<InlineCode>md-comp-dialog wm-media-viewer</InlineCode>).
            </li>
            <li>
              Photos read best on black, so the viewer fills the window with a black backdrop and
              shows its controls in the theme&apos;s dark colour scheme, in light and dark mode
              alike. The top bar is 56px high, and 64px from 840px, with the count in{' '}
              <InlineCode>title-medium</InlineCode> and digits of one width; its icon buttons are{' '}
              <InlineCode>standard</InlineCode> and keep density 0. Previous and Next are the
              see-through discs of <InlineCode>FeaturedCarousel</InlineCode> and{' '}
              <InlineCode>Shelf</InlineCode>, so they show over any photo. A menu passed in{' '}
              <InlineCode>actions</InlineCode> matches.
            </li>
            <li>
              The <InlineCode>--wm-media-viewer-*</InlineCode> tokens hold every measure: the
              bar&apos;s height, the room around the photo, the arrows&apos; size and place, the
              caption&apos;s gap and width, the shade, the slide, the fade, and how long the
              controls wait before they hide (<InlineCode>--wm-media-viewer-hide-delay</InlineCode>
              ). The sizes that follow the window end in <InlineCode>-compact</InlineCode>,{' '}
              <InlineCode>-medium</InlineCode> and <InlineCode>-expanded</InlineCode>. Set them on
              the viewer, with <InlineCode>className</InlineCode> or <InlineCode>style</InlineCode>,
              or in your theme. The discs&apos; colours are the shared{' '}
              <InlineCode>--wm-on-media-*</InlineCode>.
            </li>
            <li>
              With reduced motion it only fades, and photos change and zoom without moving; the
              controls still fade.
            </li>
            <li>
              As on the core <InlineCode>Dialog</InlineCode>, <InlineCode>className</InlineCode> and{' '}
              <InlineCode>style</InlineCode> go on the outermost, full-window layer, so a layout
              class never hides or clips the viewer; <InlineCode>ref</InlineCode> and other
              attributes go on the panel. <InlineCode>classNames</InlineCode> reaches the{' '}
              <InlineCode>panel</InlineCode>, the <InlineCode>backdrop</InlineCode>, the{' '}
              <InlineCode>toolbar</InlineCode>, its <InlineCode>position</InlineCode> and{' '}
              <InlineCode>actions</InlineCode>, the <InlineCode>media</InlineCode> area,{' '}
              <InlineCode>previous</InlineCode>, <InlineCode>next</InlineCode> and the{' '}
              <InlineCode>caption</InlineCode>, and on a video the player&apos;s{' '}
              <InlineCode>video</InlineCode> box, the poster&apos;s{' '}
              <InlineCode>playMark</InlineCode> and the <InlineCode>videoError</InlineCode> notice;
              the player&apos;s own parts take <InlineCode>playerProps.classNames</InlineCode>.
            </li>
            <li>
              The panel carries <InlineCode>data-kind</InlineCode> (<InlineCode>photo</InlineCode>{' '}
              or <InlineCode>video</InlineCode>) of the open item, each slide its own, and a video
              slide <InlineCode>data-player</InlineCode>: <InlineCode>loading</InlineCode>,{' '}
              <InlineCode>ready</InlineCode> or <InlineCode>failed</InlineCode> on the open one,{' '}
              <InlineCode>poster</InlineCode> on the others. The play mark reads the shared{' '}
              <InlineCode>--wm-on-media-play-mark-size</InlineCode> and{' '}
              <InlineCode>-icon-size</InlineCode>, and the player its own tokens, on the Video
              player page.
            </li>
            <li>
              <InlineCode>closeIcon</InlineCode>, <InlineCode>previousIcon</InlineCode>,{' '}
              <InlineCode>nextIcon</InlineCode>, <InlineCode>zoomInIcon</InlineCode>,{' '}
              <InlineCode>zoomOutIcon</InlineCode> and <InlineCode>playIcon</InlineCode> (the
              poster&apos;s play mark) replace the built-in icons (Previous and Next are mirrored in
              right-to-left layouts). Forced colours keep every control and the focus ring visible.
            </li>
          </ul>
          <TokenTable set={mediaViewerTokenSet} caption="MediaViewer tokens" />
        </section>
      </>
    ),
  };
}
