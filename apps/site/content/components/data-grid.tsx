import type { ComponentDoc } from './doc';
import { dataGridTokenSet } from '@windmorph/react-pro/data-grid';
import { TokenTable } from '../../components/token-table';
import { InlineCode } from '../../components/inline-code';
import { CodeList, exampleSection } from './example-list';

const TEXT = 'text-body-large text-on-surface-variant';
const LIST = `flex flex-col gap-2 ps-5 ${TEXT} [&>li]:list-disc`;
const HEADING = 'text-headline-small text-on-surface';
const SECTION = 'flex flex-col gap-3';

const SLOTS = [
  'root',
  'scroller',
  'header',
  'headerRow',
  'headerCell',
  'rowHeaderCell',
  'body',
  'row',
  'cell',
  'editor',
  'draftIcon',
  'invalidIcon',
  'summaryRow',
  'summaryCell',
  'status',
  'loading',
  'empty',
  'error',
];

/** DataGrid page body: examples, when to use it, behaviour, parts and tokens. */
export async function DataGridBody(): Promise<ComponentDoc> {
  const overview = await exampleSection([
    {
      title: 'Editing, validation and a pinned column',
      file: 'data-grid/data-grid-editing',
      name: 'DataGridEditing',
    },
    {
      title: 'A row header, totals and cell states',
      file: 'data-grid/data-grid-summary',
      name: 'DataGridSummary',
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
            Edit records cell by cell, as in a spreadsheet, across rows and columns virtualized both
            ways. Import it from <InlineCode>@windmorph/react-pro/data-grid</InlineCode>, with{' '}
            <InlineCode>@tanstack/react-virtual</InlineCode> installed. To browse and act on rows
            instead, use a DataTable.
          </p>
        </section>
        <section className={SECTION}>
          <h2 id="behaviour" className={HEADING}>
            Behaviour
          </h2>
          <ul className={LIST}>
            <li>
              One tab stop, with links, buttons and fields in its cells too: arrows, Page Up, Page
              Down, Home, End and Ctrl + Home or End move, and the active cell stays mounted when it
              scrolls away. Alt + Enter goes to a cell&apos;s first control, and Escape back to the
              cell.
            </li>
            <li>
              Enter, F2 or typing edits. Enter and Tab commit and move, Escape cancels, and Delete
              clears the range. Pressing another cell saves the edit and moves there, and a press
              outside the grid saves it too. An edit left as it was doesn&apos;t call{' '}
              <InlineCode>onCellChange</InlineCode>.
            </li>
            <li>
              <InlineCode>validate</InlineCode> returns a message. The cell keeps what was typed, is
              marked invalid with an icon as well as colour, and shows the message below the grid;{' '}
              <InlineCode>onCellChange</InlineCode> isn&apos;t called.
            </li>
            <li>
              Editors are <InlineCode>text</InlineCode>, <InlineCode>number</InlineCode> (with{' '}
              <InlineCode>min</InlineCode> and <InlineCode>max</InlineCode>),{' '}
              <InlineCode>select</InlineCode> and <InlineCode>custom</InlineCode>, on each
              column&apos;s <InlineCode>editor</InlineCode>. A custom editor saves with{' '}
              <InlineCode>commit</InlineCode>; one that doesn&apos;t as focus leaves it stays open
              when another cell is pressed.
            </li>
            <li>
              A <InlineCode>select</InlineCode> column stores an option&apos;s{' '}
              <InlineCode>id</InlineCode> and shows its <InlineCode>label</InlineCode>. Give the
              column a <InlineCode>format</InlineCode> or a <InlineCode>cell</InlineCode> to show
              something else.
            </li>
            <li>
              A number is read strictly, in the page&apos;s locale and in the digits of any script:
              with its decimal separator and without group separators, so{' '}
              <InlineCode>1,234.5</InlineCode> is refused in English, not guessed at. A point is
              always a decimal. A phone&apos;s keypad for decimals shows only with{' '}
              <InlineCode>min</InlineCode> at 0 or more, since on some phones it has no minus.
            </li>
            <li>
              Shift with movement, or a mouse drag, selects a range; dragged past the edge, it
              scrolls on. The range is cleared when other rows or columns come under it, as after a
              sort, and <InlineCode>onSelectionChange</InlineCode> gets{' '}
              <InlineCode>null</InlineCode>. It ends too once focus goes to a cell outside it.
            </li>
            <li>
              On a touch screen a swipe scrolls and leaves an open edit, the active cell and the
              range as they are. A tap goes to a cell and saves the edit left open.
            </li>
            <li>
              Links, buttons and fields go in a column&apos;s <InlineCode>cell</InlineCode>. A press
              on one reaches it, and neither edits the cell nor moves the active one. While one has
              focus, copy and paste are its own.
            </li>
            <li>
              <InlineCode>getRowId</InlineCode> gives a row the same id for as long as it lives, and
              across reloads: with a new one it is another row to the grid, and an edit under way in
              it is cut off, as when the row is deleted.
            </li>
            <li>
              <InlineCode>getCellState</InlineCode> gives a cell a semantic state with a label, so
              colour is never alone. <InlineCode>summaryRows</InlineCode> are the app&apos;s: the
              grid never computes totals.
            </li>
            <li>
              Rows and columns are placed from the <InlineCode>row-height</InlineCode>,{' '}
              <InlineCode>header-height</InlineCode> and <InlineCode>row-header-width</InlineCode>{' '}
              tokens, and follow a change to them, a theme switch or density.
            </li>
          </ul>
        </section>
        <section className={SECTION}>
          <h2 id="copy-and-paste" className={HEADING}>
            Copy and paste
          </h2>
          <p className={TEXT}>
            Both use tab-separated text, so they work with spreadsheets. A paste goes from the
            active cell, or from the range&apos;s first cell whatever its size; one value pasted
            over a range fills the range. Each value has to fit its column:
          </p>
          <ul className={LIST}>
            <li>
              A column with options takes the <InlineCode>id</InlineCode> or the{' '}
              <InlineCode>label</InlineCode> of one and keeps the <InlineCode>id</InlineCode>. Other
              text is refused with <InlineCode>labels.invalidValue</InlineCode>. Copying gives the{' '}
              <InlineCode>id</InlineCode>.
            </li>
            <li>
              A <InlineCode>number</InlineCode> or <InlineCode>currency</InlineCode> column takes
              numbers, with an editor of your own too. Text that isn&apos;t one, or is outside the
              editor&apos;s limits, is refused with <InlineCode>labels.invalidNumber</InlineCode>.
            </li>
            <li>
              An empty text clears a cell with options or numbers (<InlineCode>null</InlineCode>),
              and leaves an empty text in the others. Read-only cells are passed over.
            </li>
            <li>
              <InlineCode>validate</InlineCode> is asked about each new value. A refused one shows
              in its cell with the mark and the message, and <InlineCode>onCellChange</InlineCode>{' '}
              is called neither for it nor for a value the cell already has.
            </li>
            <li>
              <InlineCode>onPaste</InlineCode> gets the values read this way. Return{' '}
              <InlineCode>false</InlineCode> to reject the paste, or the cells corrected: a
              corrected <InlineCode>value</InlineCode> is saved as it is, and a corrected{' '}
              <InlineCode>text</InlineCode> is read again.
            </li>
            <li>
              The grid says how many cells were pasted, with{' '}
              <InlineCode>labels.pasted(count)</InlineCode> (&quot;4 cells pasted&quot;), or, when
              some were refused, <InlineCode>labels.pastedWithRefused(pasted, refused)</InlineCode>{' '}
              (&quot;4 cells pasted, 2 refused&quot;).
            </li>
          </ul>
        </section>
        <section className={SECTION}>
          <h2 id="unsaved-text" className={HEADING}>
            Unsaved text
          </h2>
          <p className={TEXT}>
            An edit can be cut off before it&apos;s saved: an <InlineCode>error</InlineCode>{' '}
            replaces the rows, a reload shows the placeholder, or someone else removes the row. The
            grid keeps the text of a text or number editor.
          </p>
          <ul className={LIST}>
            <li>
              The editor opens again with it when the cell comes back, if focus has stayed in the
              grid and the person hasn&apos;t moved to another cell, made a range or begun another
              edit. Otherwise the text waits for the next edit of that cell, and the cell shows its
              value with an edit icon and <InlineCode>data-draft</InlineCode>. Escape in the editor
              drops the text.
            </li>
            <li>
              If the row was removed, the grid says so. The text stays in case the row comes back,
              until another change is saved; clearing a cell doesn&apos;t count. A row that is
              filtered out during the edit counts as removed.
            </li>
            <li>
              Delete and Backspace then do nothing in the cell that took the row&apos;s place, so
              keys still meant for the text clear no other row. They work again once the person
              moves to another cell, makes a range, begins another edit or leaves the grid.
            </li>
            <li>
              An edit goes on when the grid&apos;s pane folds to no height and opens again. If focus
              went to something else on the page meanwhile, the text waits on its cell instead.
            </li>
            <li>
              The grid keeps one text at a time and never saves it by itself. If the cell&apos;s
              value changed meanwhile, saving the text replaces it.
            </li>
            <li>
              Change its words with <InlineCode>labels.unsavedText</InlineCode> (&quot;Unsaved
              text&quot;) and <InlineCode>labels.rowRemoved</InlineCode> (&quot;The row was removed.
              Your text wasn&rsquo;t saved.&quot;), its icon with{' '}
              <InlineCode>icons.draft</InlineCode>, and the icon&apos;s colour with{' '}
              <InlineCode>--wm-data-grid-draft-color</InlineCode>.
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
          Set the tokens below on the grid or any ancestor. Its editors are the core&apos;s fields,
          which keep their own tokens. Style each part with <InlineCode>classNames</InlineCode>:{' '}
          <CodeList names={SLOTS} />.
        </p>
        <TokenTable set={dataGridTokenSet} caption="DataGrid tokens" />
      </section>
    ),
  };
}
