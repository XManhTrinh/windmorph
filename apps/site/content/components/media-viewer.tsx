import type { ComponentDoc } from './doc';
import { ExampleViewer } from '../../components/example-viewer';
import { readExampleSource } from '../../lib/example-source';
import { highlightSource } from '../../lib/highlight';
import { InlineCode } from '../../components/inline-code';
import { lazyExample } from '../../lib/lazy-example';

const MediaViewerActions = lazyExample('media-viewer/media-viewer-actions', 'MediaViewerActions');
const MediaViewerGallery = lazyExample('media-viewer/media-viewer-gallery', 'MediaViewerGallery');
const MediaViewerVideos = lazyExample('media-viewer/media-viewer-videos', 'MediaViewerVideos');

/** Media viewer page body: purpose, examples, gestures and theming. */
export async function MediaViewerBody(): Promise<ComponentDoc> {
  const [gallery, videos, actions] = await Promise.all([
    readExampleSource('media-viewer/media-viewer-gallery.tsx'),
    readExampleSource('media-viewer/media-viewer-videos.tsx'),
    readExampleSource('media-viewer/media-viewer-actions.tsx'),
  ]);
  const [galleryHtml, videosHtml, actionsHtml] = await Promise.all([
    highlightSource(gallery),
    highlightSource(videos),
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
            caption and position (&quot;Photo 2 of 7&quot;). Use it wherever photos and videos are
            shown as thumbnails: posts, listings, profiles and catalogues. It is{' '}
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
              The video code loads only when the items hold a video, and the player only once a
              video is open or beside it, so a viewer of photos alone grows by under a kilobyte.
              Until the player is in, the slide shows the poster with Play (a press is remembered
              and starts the video once it arrives), then a loading indicator; if it can&apos;t be
              loaded, the slide says so (<InlineCode>labels.videoError</InlineCode>) with Try again.
            </li>
            <li>
              In a set with a video, the position reads &quot;2 of 4&quot; and a video&apos;s slide
              is named &quot;Video: …&quot; (<InlineCode>labels.video</InlineCode>), since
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
              settles on the fast spatial spring. A quick flick is enough, and past the first or
              last photo the drag resists.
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
              still moves between items or closes. Videos don&apos;t zoom: the zoom buttons go and
              double-tap, pinch and the zoom keys do nothing there.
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
              alike. The top bar is the full-screen header&apos;s 56px, with the position in{' '}
              <InlineCode>title-large</InlineCode>; its icon buttons are{' '}
              <InlineCode>standard</InlineCode> and keep density 0, and Previous and Next are tonal
              so they stay visible over a bright photo. A menu passed in{' '}
              <InlineCode>actions</InlineCode> matches.
            </li>
            <li>With reduced motion it only fades, and photos change and zoom without moving.</li>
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
        </section>
      </>
    ),
  };
}
