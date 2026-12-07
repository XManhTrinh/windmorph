import type { ComponentDoc } from './doc';
import { mediaUploadGridTokenSet } from '@windmorph/react-pro';
import { ExampleViewer } from '../../components/example-viewer';
import { TokenTable } from '../../components/token-table';
import { readExampleSource } from '../../lib/example-source';
import { highlightSource } from '../../lib/highlight';
import { InlineCode } from '../../components/inline-code';
import { lazyExample } from '../../lib/lazy-example';

const MediaUploadGridComposer = lazyExample(
  'media-upload-grid/media-upload-grid-composer',
  'MediaUploadGridComposer',
);
const MediaUploadGridDisabled = lazyExample(
  'media-upload-grid/media-upload-grid-disabled',
  'MediaUploadGridDisabled',
);
const MediaUploadGridRow = lazyExample(
  'media-upload-grid/media-upload-grid-row',
  'MediaUploadGridRow',
);
const MediaUploadGridVideo = lazyExample(
  'media-upload-grid/media-upload-grid-video',
  'MediaUploadGridVideo',
);

/** Media upload grid page body: purpose, examples, the app's part and theming. */
export async function MediaUploadGridBody(): Promise<ComponentDoc> {
  const [composer, row, video, disabled] = await Promise.all([
    readExampleSource('media-upload-grid/media-upload-grid-composer.tsx'),
    readExampleSource('media-upload-grid/media-upload-grid-row.tsx'),
    readExampleSource('media-upload-grid/media-upload-grid-video.tsx'),
    readExampleSource('media-upload-grid/media-upload-grid-disabled.tsx'),
  ]);
  const [composerHtml, rowHtml, videoHtml, disabledHtml] = await Promise.all([
    highlightSource(composer),
    highlightSource(row),
    highlightSource(video),
    highlightSource(disabled),
  ]);

  return {
    overview: (
      <>
        <section className="flex flex-col gap-6">
          <h2 id="examples" className="text-headline-small text-on-surface">
            Examples
          </h2>
          <ExampleViewer
            title="A post composer: progress, retry, sorting by drag, a menu and one note for refused files"
            code={composer}
            html={composerHtml}
            fileName="media-upload-grid-composer.tsx"
          >
            <MediaUploadGridComposer />
          </ExampleViewer>
          <ExampleViewer
            title="One scrolling row"
            code={row}
            html={rowHtml}
            fileName="media-upload-grid-row.tsx"
          >
            <MediaUploadGridRow />
          </ExampleViewer>
          <ExampleViewer
            title="Videos: a poster with its length, one still processing, and tiles that open the viewer"
            code={video}
            html={videoHtml}
            fileName="media-upload-grid-video.tsx"
          >
            <MediaUploadGridVideo />
          </ExampleViewer>
          <ExampleViewer
            title="Disabled while the post is sent"
            code={disabled}
            html={disabledHtml}
            fileName="media-upload-grid-disabled.tsx"
          >
            <MediaUploadGridDisabled />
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
            The photos and videos someone is adding to a post, listing or product: a square
            thumbnail for each, with its upload progress or the reason it failed, a remove button,
            an optional menu, and an &quot;Add photos&quot; tile. Files dropped on the grid are
            added too, and tiles reorder by dragging: the other tiles slide aside to show where the
            dragged one will land. It is{' '}
            <strong className="text-on-surface">not an M3 component</strong>: it comes from{' '}
            <InlineCode>@windmorph/react-pro</InlineCode>, built on React Aria&apos;s grid list drag
            and drop and the library&apos;s File trigger, Icon buttons, Menu and progress
            indicators.
          </p>
          <p className="text-body-large text-on-surface-variant">
            A grid fills its container&apos;s width with 3 columns, 4 from 600px and 5 from 840px
            (the grid&apos;s own width, so it fits a dialog as well as a page);{' '}
            <InlineCode>{'layout="row"'}</InlineCode> is one scrolling row of 112px tiles. Below
            280px the grid drops to 2 columns, so tiles stay 88px or more and their corner
            buttons&apos; touch targets never overlap.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 id="the-apps-part" className="text-headline-small text-on-surface">
            The app&apos;s part
          </h2>
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              The grid keeps nothing: the app holds the photos in <InlineCode>items</InlineCode> and
              changes them in the callbacks. <InlineCode>onFileAccept(files)</InlineCode> gets only
              files matching <InlineCode>accept</InlineCode>, and no more than fit under{' '}
              <InlineCode>maxItems</InlineCode>; at the limit the add tile goes away.{' '}
              <InlineCode>accept</InlineCode> reads as <InlineCode>FileTrigger</InlineCode>&apos;s:
              list the extensions beside the MIME types (
              <InlineCode>{"['text/csv', '.csv']"}</InlineCode>), since a file&apos;s type comes
              from the system and can differ from the one you expect; <InlineCode>*</InlineCode> or{' '}
              <InlineCode>*/*</InlineCode> takes any file, and an entry may hold several types,
              comma-separated. <InlineCode>onFileReject(rejections)</InlineCode> gets the files a
              pick or drop brought that weren&apos;t taken, after{' '}
              <InlineCode>onFileAccept</InlineCode> and never with an empty list, each with its{' '}
              <InlineCode>reason</InlineCode> (<InlineCode>type</InlineCode>, off{' '}
              <InlineCode>accept</InlineCode>, or <InlineCode>room</InlineCode>, past{' '}
              <InlineCode>maxItems</InlineCode>), so you can say why a file didn&apos;t appear. A
              full grid still takes a drop, only to report it: its files off{' '}
              <InlineCode>accept</InlineCode> as <InlineCode>type</InlineCode>, those matching as{' '}
              <InlineCode>room</InlineCode>; it isn&apos;t drawn as a drop target then. A drag whose
              types can&apos;t match <InlineCode>accept</InlineCode> is refused while it&apos;s over
              the grid, with the no-drop cursor, so it&apos;s never reported.
            </li>
            <li>
              <InlineCode>onFilePick(pick)</InlineCode> is called once for each pick or drop that
              brings files, with all of them: <InlineCode>accepted</InlineCode> (what{' '}
              <InlineCode>onFileAccept</InlineCode> gets) and <InlineCode>rejected</InlineCode>{' '}
              (what <InlineCode>onFileReject</InlineCode> gets), each in the order the files came;{' '}
              <InlineCode>accepted</InlineCode> is empty when every file was refused. It runs first,
              then the other two, all in the same task, so the composer above adds what fits and
              says once what was left out from one call. It alone is enough for the add tile and
              drops, and each callback gets its own copy of the lists.
            </li>
            <li>
              Show a chosen file at once with <InlineCode>URL.createObjectURL(file)</InlineCode> as
              its <InlineCode>previewUrl</InlineCode> (and revoke it when it&apos;s removed), set{' '}
              <InlineCode>{"status: 'uploading'"}</InlineCode> and report{' '}
              <InlineCode>progress</InlineCode> from 0 to 1. Without a progress value the
              tile&apos;s progress ring turns indeterminate, and eases into the value once one
              arrives (one indicator throughout, as M3 asks, never a loading indicator that becomes
              a progress indicator); <InlineCode>wavy</InlineCode> draws it as the wavy indicator,
              filling the same round. The round is 48px on tiles of about 97px and up, and smaller
              on smaller tiles (36px at 88px), so it always clears the remove button. On failure,
              set <InlineCode>{"status: 'error'"}</InlineCode> and a short{' '}
              <InlineCode>error</InlineCode>; when trying again can't help (a video refused for its
              length), <InlineCode>{'retryable: false'}</InlineCode> leaves out its Retry. A file
              waiting its turn takes <InlineCode>{"status: 'queued'"}</InlineCode>: the photo at
              full strength with a quiet &quot;Waiting&quot; chip and no progress.{' '}
              <InlineCode>statusText</InlineCode> gives a tile its own words for its state
              (&quot;Processing&quot; while the server converts a video), shown and announced in
              place of the default ones.
            </li>
            <li>
              A video is an item with <InlineCode>{"kind: 'video'"}</InlineCode>: its{' '}
              <InlineCode>previewUrl</InlineCode> is a frame you made (a{' '}
              <InlineCode>&lt;canvas&gt;</InlineCode> grab of the chosen file, or the server&apos;s
              poster), since the grid never loads the video, and an empty string shows the
              tile&apos;s surface with a video icon until you have one. It shows a play mark and,
              with <InlineCode>duration</InlineCode> in seconds, its length in a{' '}
              <InlineCode>DurationTag</InlineCode>; its name says it&apos;s a video and how long it
              runs (<InlineCode>labels.video</InlineCode>). Name videos in{' '}
              <InlineCode>labels.add</InlineCode> and <InlineCode>labels.dropHere</InlineCode> too
              when <InlineCode>accept</InlineCode> takes them (&quot;Add photos or videos&quot;).
            </li>
            <li>
              <InlineCode>onAction(key, tile)</InlineCode> opens a tile on a press, Enter or Space:
              to watch a video or trim it before posting. The pressed tile comes second, for{' '}
              <InlineCode>MediaViewer</InlineCode>&apos;s <InlineCode>origin</InlineCode>, so the
              viewer grows out of it, as the video example does (a one-argument handler still
              works). A drag or a long press still reorders and never calls it. With{' '}
              <InlineCode>onReorder</InlineCode> too, Enter opens the tile, so Alt + Enter (Option +
              Enter on Apple devices) picks it up from the keyboard, and the tile says so to
              keyboard users (<InlineCode>labels.dragHint</InlineCode>). Pass{' '}
              <InlineCode>dragHint</InlineCode> as a function and it is handed the key&apos;s name
              on this device (<InlineCode>labels.altKey</InlineCode>: &quot;Alt&quot;, or
              &quot;Option&quot; on Apple devices), so one translation fits every device; a string
              is shown as it is.
            </li>
            <li>
              <InlineCode>onReorder(keys)</InlineCode> gets every key in the new order: exactly the
              order the tiles showed when the photo was dropped. While a photo is dragged (mouse,
              touch or keyboard) the other tiles slide aside to open the place it will land, and the
              dragged tile, dimmed, moves into it; the photo under the pointer is drawn at M3&apos;s
              dragged elevation. Pass the new order back in <InlineCode>items</InlineCode> within a
              second, or the tiles slide back. Files dragged in from outside part nothing: they go
              to the end. A photo&apos;s menu (<InlineCode>itemActions</InlineCode>, here Move
              earlier and Move later) is another way to reorder that needs no dragging; pass a
              function to give each photo its own entries.
            </li>
            <li>
              A tile that can be dragged shows the grab cursor; one that also opens shows the
              pointer, then the grab cursor after 800ms of hover (
              <InlineCode>--wm-media-upload-grid-grab-delay</InlineCode>). While one of the
              grid&apos;s own photos is dragged, the root carries{' '}
              <InlineCode>data-sorting</InlineCode>, to style the grid during a sort.
            </li>
            <li>
              Check every file on the server too: its name and type can lie. Pasting photos is up to
              the app, which owns the focused text field.
            </li>
            <li>
              A failed photo&apos;s Retry sits in the start corner (its action menu steps aside), so
              no two 48px targets overlap; with <InlineCode>{'retryable: false'}</InlineCode> there
              is no Retry, and the menu keeps the corner. Removing a photo moves focus to its
              neighbour without scrolling the page, and the arrow keys stop at the grid&apos;s edge
              rather than scrolling it.
            </li>
          </ul>
        </section>
      </>
    ),
    api: (
      <>
        <section className="flex flex-col gap-3">
          <h2 id="theming" className="text-headline-small text-on-surface">
            Theming &amp; tokens
          </h2>
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              Tiles have medium corners (<InlineCode>--wm-media-upload-grid-corner</InlineCode>) on{' '}
              <InlineCode>surface-container-highest</InlineCode> while a photo loads; the row&apos;s
              tile size is <InlineCode>--wm-media-upload-grid-tile-size</InlineCode>.
            </li>
            <li>
              Nothing relies on a photo&apos;s colours: the corner buttons sit on{' '}
              <InlineCode>surface-container-highest</InlineCode> (
              <InlineCode>--wm-media-upload-grid-control-container</InlineCode> and{' '}
              <InlineCode>-content</InlineCode>), progress on a circle of the same, and errors on an{' '}
              <InlineCode>error-container</InlineCode> strip. The add tile is{' '}
              <InlineCode>secondary-container</InlineCode>. A waiting tile&apos;s chip, and an
              uploading tile&apos;s own words, sit on{' '}
              <InlineCode>surface-container-highest</InlineCode> (
              <InlineCode>--wm-media-upload-grid-queued-container</InlineCode> and{' '}
              <InlineCode>-content</InlineCode>); a video&apos;s play mark is the on-media container
              (<InlineCode>--wm-media-upload-grid-play-mark-size</InlineCode>, at most 40% of the
              tile, and <InlineCode>-icon-size</InlineCode>, which default to the shared{' '}
              <InlineCode>--wm-on-media-play-mark-size</InlineCode> and{' '}
              <InlineCode>-icon-size</InlineCode> that <InlineCode>MediaGrid</InlineCode> and{' '}
              <InlineCode>MediaViewer</InlineCode> read too; the on-media tokens are on the Video
              player page), and its length the <InlineCode>DurationTag</InlineCode>&apos;s own look.
            </li>
            <li>
              While a photo is dragged the other tiles slide aside on the default spatial spring (
              <InlineCode>--wm-media-upload-grid-slide-duration</InlineCode> and{' '}
              <InlineCode>-slide-easing</InlineCode>), and the dragged tile, dimmed under the 16%
              dragged layer, takes the place it will land. The picture under the pointer is the
              photo alone (a video keeps its play mark) at the tile&apos;s size and corners, with
              the dragged layer and M3&apos;s level 4 shadow (
              <InlineCode>--wm-media-upload-grid-dragged-elevation</InlineCode>), and no corner
              buttons; <InlineCode>classNames.preview</InlineCode> reaches it. Files dragged over
              the grid show a dashed <InlineCode>primary</InlineCode> outline and the drop message.
              Photos show the pressed state and ripple as they&apos;re picked up. After a change of
              order tiles slide to their new places on the default spatial spring, and new ones grow
              in on the fast one; with reduced motion the tiles jump instead of sliding, and a new
              photo still fades in. An uploading photo isn&apos;t dimmed. Disabled and drag
              opacities use the system <InlineCode>--md-sys-state-disabled-*</InlineCode> tokens.
              Forced colours draw the edges and outline in system colours, and the dragged tile a
              dashed <InlineCode>Highlight</InlineCode> edge in place of its dim.
            </li>
            <li>
              The corner buttons stay at density 0 in a dense theme, as the tiles keep their size.
            </li>
            <li>
              <InlineCode>classNames</InlineCode> styles the <InlineCode>root</InlineCode>,{' '}
              <InlineCode>grid</InlineCode>, each <InlineCode>item</InlineCode>,{' '}
              <InlineCode>image</InlineCode> and <InlineCode>status</InlineCode>, the{' '}
              <InlineCode>remove</InlineCode>, <InlineCode>retry</InlineCode> and{' '}
              <InlineCode>actions</InlineCode> buttons, the <InlineCode>add</InlineCode> tile and
              the <InlineCode>drop</InlineCode> overlay, a video&apos;s{' '}
              <InlineCode>playMark</InlineCode> and <InlineCode>duration</InlineCode>, and the drag{' '}
              <InlineCode>preview</InlineCode>. <InlineCode>removeIcon</InlineCode>,{' '}
              <InlineCode>retryIcon</InlineCode>, <InlineCode>actionsIcon</InlineCode>,{' '}
              <InlineCode>addIcon</InlineCode>, <InlineCode>playIcon</InlineCode> and{' '}
              <InlineCode>videoIcon</InlineCode> (a video with no poster yet) replace the icons.
            </li>
            <li>
              Set the tokens below on the grid (<InlineCode>className</InlineCode>) or any ancestor;
              the root is marked{' '}
              <InlineCode>data-tokens=&quot;wm-media-upload-grid&quot;</InlineCode>.
            </li>
          </ul>
          <TokenTable set={mediaUploadGridTokenSet} caption="Media upload grid tokens" />
        </section>
      </>
    ),
  };
}
