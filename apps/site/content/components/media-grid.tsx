import type { ComponentDoc } from './doc';
import { mediaGridTokenSet } from '@windmorph/react-pro';
import { ExampleViewer } from '../../components/example-viewer';
import { TokenTable } from '../../components/token-table';
import { readExampleSource } from '../../lib/example-source';
import { highlightSource } from '../../lib/highlight';
import { InlineCode } from '../../components/inline-code';
import { lazyExample } from '../../lib/lazy-example';

const MediaGridViewer = lazyExample('media-grid/media-grid-viewer', 'MediaGridViewer');
const MediaGridColumns = lazyExample('media-grid/media-grid-columns', 'MediaGridColumns');
const MediaGridSources = lazyExample('media-grid/media-grid-sources', 'MediaGridSources');
const MediaGridFailed = lazyExample('media-grid/media-grid-failed', 'MediaGridFailed');
const MediaGridVideos = lazyExample('media-grid/media-grid-videos', 'MediaGridVideos');

/** MediaGrid page body: purpose, example, behaviour and tokens. */
export async function MediaGridBody(): Promise<ComponentDoc> {
  const source = await readExampleSource('media-grid/media-grid-viewer.tsx');
  const html = await highlightSource(source);

  const columns = await readExampleSource('media-grid/media-grid-columns.tsx');
  const columnsHtml = await highlightSource(columns);

  const sources = await readExampleSource('media-grid/media-grid-sources.tsx');
  const sourcesHtml = await highlightSource(sources);

  const failed = await readExampleSource('media-grid/media-grid-failed.tsx');
  const failedHtml = await highlightSource(failed);

  const videos = await readExampleSource('media-grid/media-grid-videos.tsx');
  const videosHtml = await highlightSource(videos);
  return {
    overview: (
      <>
        <section className="flex flex-col gap-6">
          <h2 id="examples" className="text-headline-small text-on-surface">
            Examples
          </h2>
          <ExampleViewer
            title="A profile’s photos with the viewer"
            code={source}
            html={html}
            fileName="media-grid-viewer.tsx"
          >
            <MediaGridViewer />
          </ExampleViewer>
          <ExampleViewer
            title="Every photo, in four columns"
            code={columns}
            html={columnsHtml}
            fileName="media-grid-columns.tsx"
          >
            <MediaGridColumns />
          </ExampleViewer>
          <ExampleViewer
            title="Photos stored at several widths"
            code={sources}
            html={sourcesHtml}
            fileName="media-grid-sources.tsx"
          >
            <MediaGridSources />
          </ExampleViewer>
          <ExampleViewer
            title="A photo that can’t be loaded"
            code={failed}
            html={failedHtml}
            fileName="media-grid-failed.tsx"
          >
            <MediaGridFailed />
          </ExampleViewer>
          <ExampleViewer
            title="Photos and videos"
            code={videos}
            html={videosHtml}
            fileName="media-grid-videos.tsx"
          >
            <MediaGridVideos />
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
            Square photo and video tiles: a row that scrolls sideways on compact windows and a grid
            from medium windows up, such as a profile&apos;s photos or a listing&apos;s gallery.
            Pressing a tile tells the app which, and passes the tile, so it can open{' '}
            <InlineCode>MediaViewer</InlineCode> there, growing out of the tile (its{' '}
            <InlineCode>origin</InlineCode>), with what it wants around it. It is{' '}
            <strong className="text-on-surface">not an M3 component</strong>, so it comes from{' '}
            <InlineCode>@windmorph/react-pro</InlineCode>.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 id="behaviour" className="text-headline-small text-on-surface">
            Behaviour
          </h2>
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              <InlineCode>max</InlineCode> caps the tiles shown; <InlineCode>columns</InlineCode>{' '}
              sets the grid from medium up (3).
            </li>
            <li>
              On compact windows the row scrolls with snap points; from medium up the grid&apos;s
              outer corners are rounded and inner corners square.
            </li>
            <li>Images load lazily and fill their square tiles.</li>
            <li>
              An item with <InlineCode>{"kind: 'video'"}</InlineCode> is a video tile: its{' '}
              <InlineCode>src</InlineCode> is the poster, shown with a play mark in the middle and,
              with <InlineCode>duration</InlineCode> in seconds, its length in a{' '}
              <InlineCode>DurationTag</InlineCode>; the grid never loads the video. Its name says
              it&apos;s a video and how long it runs (&quot;Beach at noon, video, 1 minute, 24
              seconds&quot;, <InlineCode>labels.video</InlineCode>, or the{' '}
              <InlineCode>LabelsProvider</InlineCode>&apos;s <InlineCode>MediaGrid</InlineCode>{' '}
              words). A video whose poster can&apos;t be loaded keeps its square with the play mark
              alone. Open it in <InlineCode>MediaViewer</InlineCode>, which plays videos, from{' '}
              <InlineCode>onAction</InlineCode>.
            </li>
            <li>
              An item&apos;s <InlineCode>srcSet</InlineCode> in widths lets each tile load the
              smallest file that fills it. The grid says how wide a tile shows (
              <InlineCode>sizes</InlineCode>) from its own layout: the tile&apos;s laid-out width
              where the browser reads it (<InlineCode>auto</InlineCode>), else the row&apos;s 112px
              tile on compact windows and an equal share of the window from medium up. Pass your own{' '}
              <InlineCode>sizes</InlineCode> when the grid is narrower than the window (in a column,
              a card or a dialog), or when the tile&apos;s width or the columns are set in CSS, as
              the example of photos at several widths does.
            </li>
            <li>
              A photo that can&apos;t be loaded keeps its tile: a square in a container colour with
              an icon (<InlineCode>fallbackIcon</InlineCode>) in place of the photo, marked{' '}
              <InlineCode>data-status=&quot;error&quot;</InlineCode>. It is still a button named by
              the photo&apos;s <InlineCode>alt</InlineCode> and still calls{' '}
              <InlineCode>onAction</InlineCode>. A failure is noticed in the server&apos;s HTML too,
              where a photo can fail before the page hydrates; a photo with no address shows the
              placeholder at once; and a new <InlineCode>src</InlineCode> or{' '}
              <InlineCode>srcSet</InlineCode> is a new try.
            </li>
            <li>
              <InlineCode>onAction</InlineCode> gets the pressed tile&apos;s index and the tile
              itself: pass the tile to <InlineCode>MediaViewer</InlineCode>&apos;s{' '}
              <InlineCode>origin</InlineCode> for the M3 container transform.
            </li>
            <li>
              Each tile shows the core&apos;s state layer over its photo (hover, focus) and the
              press ripple. The list is a Tab stop only while the compact row scrolls.
            </li>
          </ul>
        </section>
      </>
    ),
    api: (
      <>
        <section className="flex flex-col gap-3">
          <h2 id="theming-and-tokens" className="text-headline-small text-on-surface">
            Theming &amp; tokens
          </h2>
          <p className="text-body-large text-on-surface-variant">
            Set the tokens below on a grid or any ancestor. Style the parts with{' '}
            <InlineCode>classNames</InlineCode> (<InlineCode>root</InlineCode>,{' '}
            <InlineCode>item</InlineCode>, <InlineCode>tile</InlineCode>,{' '}
            <InlineCode>image</InlineCode>, <InlineCode>fallback</InlineCode> for the placeholder of
            a photo that can&apos;t be loaded, and a video tile&apos;s{' '}
            <InlineCode>playMark</InlineCode> and <InlineCode>duration</InlineCode>);{' '}
            <InlineCode>playIcon</InlineCode> replaces the play mark&apos;s icon. A video tile
            carries <InlineCode>data-kind=&quot;video&quot;</InlineCode>. The play mark&apos;s size
            is the shared <InlineCode>--wm-on-media-play-mark-size</InlineCode> and{' '}
            <InlineCode>-icon-size</InlineCode>, on the Video player page.
          </p>
          <TokenTable set={mediaGridTokenSet} caption="Media grid tokens" />
        </section>
      </>
    ),
  };
}
