import type { ComponentDoc } from './doc';
import { dataTableTokenSet } from '@windmorph/react-pro';
import { TokenTable } from '../../components/token-table';
import { InlineCode } from '../../components/inline-code';
import { CodeList, exampleSection } from './example-list';

const TEXT = 'text-body-large text-on-surface-variant';
const LIST = `flex flex-col gap-2 ps-5 ${TEXT} [&>li]:list-disc`;
const HEADING = 'text-headline-small text-on-surface';
const SECTION = 'flex flex-col gap-3';

const SLOTS = [
  'root',
  'toolbar',
  'search',
  'filterButton',
  'actions',
  'columnsButton',
  'bulkBar',
  'bulkCount',
  'bulkActions',
  'chips',
  'chip',
  'clearAll',
  'container',
  'table',
  'header',
  'headerRow',
  'headerCell',
  'headerContent',
  'headerLabel',
  'sortIcon',
  'sortLevel',
  'resizer',
  'resizerLine',
  'body',
  'row',
  'cell',
  'rowLink',
  'selectionCell',
  'selectionCheckbox',
  'actionsCell',
  'actionButton',
  'pagination',
  'pageSize',
  'range',
  'pageButtons',
  'pageButton',
  'pageIcon',
  'compactList',
  'compactRow',
  'compactFigure',
  'loading',
  'skeletonRow',
  'skeletonRows',
  'skeletonCell',
  'progress',
  'empty',
  'error',
  'columnSettings',
  'settingsRow',
  'settingsName',
  'filterDialog',
  'filterFields',
  'filterRange',
];

/** DataTable page body: examples, when to use it, behaviour, parts and tokens. */
export async function DataTableBody(): Promise<ComponentDoc> {
  const overview = await exampleSection([
    {
      title: 'Search, sort, filter, columns and pages',
      file: 'data-table/data-table-tools',
      name: 'DataTableTools',
    },
    {
      title: 'Selection, a bulk bar and row actions',
      file: 'data-table/data-table-selection',
      name: 'DataTableSelection',
    },
    { title: 'Data from a server', file: 'data-table/data-table-server', name: 'DataTableServer' },
    { title: 'Pinned columns', file: 'data-table/data-table-pinned', name: 'DataTablePinned' },
    { title: 'Column widths', file: 'data-table/data-table-widths', name: 'DataTableWidths' },
    { title: 'A plain table', file: 'data-table/data-table-plain', name: 'DataTablePlain' },
    {
      title: 'Rows that scroll under the header',
      file: 'data-table/data-table-height',
      name: 'DataTableHeight',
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
            Browse, sort, filter, select and act on records, comparing them across columns. Use{' '}
            <InlineCode>plain</InlineCode> for a short read-only table, a DataGrid to edit cell by
            cell, and a List for items with a single column.
          </p>
        </section>
        <section className={SECTION}>
          <h2 id="column-widths" className={HEADING}>
            Column widths
          </h2>
          <ul className={LIST}>
            <li>
              <InlineCode>width: 180</InlineCode> (a number, the default) for values of a known,
              steady length: dates, amounts, ids, a status chip. A number is kept within{' '}
              <InlineCode>minWidth</InlineCode> (80 by default) and{' '}
              <InlineCode>maxWidth</InlineCode> too, so a column narrower than 80 needs a lower{' '}
              <InlineCode>minWidth</InlineCode>. In a <InlineCode>plain</InlineCode> table with
              nothing to press, a <InlineCode>width</InlineCode> under 80 stays as it is, but for
              the column that takes the spare room.
            </li>
            <li>
              <InlineCode>width: &apos;fit&apos;</InlineCode> for text whose length follows the data
              or the language: names, places, labels. The column takes the widest of its header and
              values, within <InlineCode>minWidth</InlineCode> (80 by default) and{' '}
              <InlineCode>maxWidth</InlineCode>, so a translated value isn&apos;t cut short.
            </li>
            <li>
              <InlineCode>grow</InlineCode>, with either, for the column that takes the table&apos;s
              spare width, usually the main text column. Several grow columns share it by their{' '}
              <InlineCode>width</InlineCode>, up to each one&apos;s{' '}
              <InlineCode>maxWidth</InlineCode>. A fit column that grows is never narrower than its
              content. With no <InlineCode>grow</InlineCode> column and no row actions, the last
              column takes the spare width.
            </li>
            <li>
              A person&apos;s resize wins: their width is saved in{' '}
              <InlineCode>state.widths</InlineCode> and fit stops for that column. Reset in column
              settings, or a double-click on its edge, brings fit back.
            </li>
            <li>
              Client mode measures every row&apos;s value, so the widths stay put as people page,
              sort and search; server mode fits the rows on the page. Another{' '}
              <InlineCode>type</InlineCode>, <InlineCode>format</InlineCode>,{' '}
              <InlineCode>currency</InlineCode> or <InlineCode>accessor</InlineCode> over the same
              rows fits the column again. A column with its own <InlineCode>cell</InlineCode> fits
              the cells shown, so a cell that wraps or grows with its box (several tags, a progress
              bar) should take a number instead.
            </li>
            <li>
              The server&apos;s HTML gives a fit column an estimate from its heading and longest
              value, within a few px of the measured width; the browser measures it once it shows
              and once the page&apos;s fonts load. CSS only knows how wide a font&apos;s 0 is, so
              where dates start a few px off, <InlineCode>--wm-data-table-digit-width</InlineCode>{' '}
              names your own font&apos;s digits: the average width of its 2 to 9 in{' '}
              <InlineCode>em</InlineCode>, or <InlineCode>1ch</InlineCode> when they are all as wide
              as its 0. A DataGrid&apos;s columns take numbers: it renders only the rows in view, so
              it can&apos;t measure the rest.
            </li>
          </ul>
        </section>
        <section className={SECTION}>
          <h2 id="height-and-scrolling" className={HEADING}>
            Height and scrolling
          </h2>
          <ul className={LIST}>
            <li>
              <InlineCode>maxHeight</InlineCode> (px, or any CSS length such as{' '}
              <InlineCode>&apos;60dvh&apos;</InlineCode>) caps the rows: past it they scroll under
              the header, which stays in view. The compact list scrolls within the same height.
              Without it the table is as tall as its rows.
            </li>
            <li>
              Columns wider than the table scroll sideways, and pinned columns stay in place. The
              keyboard reaches what&apos;s cut off: a grid&apos;s focus moves to every cell and
              brings it into view, and a <InlineCode>plain</InlineCode> table that cuts rows or
              columns off becomes a tab stop itself, a region named after the table, which the arrow
              and page keys scroll. The compact list kept to <InlineCode>maxHeight</InlineCode> does
              the same whenever its rows have nothing to press. When nothing is cut off it is
              neither.
            </li>
            <li>
              The arrow keys bring a cell into view only as far as it needs, so the page never jumps
              to centre the table.
            </li>
            <li>
              To let the page, or a region of your own, scroll the table instead, turn its scroller
              off with{' '}
              <InlineCode>
                classNames={'{{'} container: &apos;overflow-visible&apos;{' }}'}
              </InlineCode>
              : the header then sticks to the nearest scrolling ancestor.
            </li>
          </ul>
        </section>
        <section className={SECTION}>
          <h2 id="behaviour" className={HEADING}>
            Behaviour
          </h2>
          <ul className={LIST}>
            <li>
              Everything a person changes is one serializable <InlineCode>TableState</InlineCode>:
              order, hidden columns, widths, pins, sort, filters, search, page and selection. Pass{' '}
              <InlineCode>state</InlineCode> and <InlineCode>onStateChange</InlineCode> to save a
              view, and <InlineCode>repairTableState</InlineCode> to check a saved one against
              today&apos;s columns.
            </li>
            <li>
              <InlineCode>mode=&quot;client&quot;</InlineCode> sorts, filters and pages the array,
              up to about 5,000 rows. <InlineCode>mode=&quot;server&quot;</InlineCode> reports the
              state and takes one page and <InlineCode>totalRows</InlineCode>; the row counts stay
              true for assistive technology.
            </li>
            <li>
              A press on a header cycles ascending, descending and none. Shift adds a level, up to{' '}
              <InlineCode>maxSortLevels</InlineCode>, and each change is announced.
            </li>
            <li>
              Columns resize by dragging, or from the keyboard with R on a focused header. A
              double-click on a column&apos;s edge, or R then Enter, fits it to its content. They
              reorder by dragging a header, or in column settings, which also shows, hides and pins
              them.
            </li>
            <li>
              A selection survives page changes and clears when the search or filters change the
              set. In server mode the bulk bar offers every matching row, through{' '}
              <InlineCode>selection.allMatching</InlineCode>.
            </li>
            <li>
              A row that is no longer in <InlineCode>rows</InlineCode> isn&apos;t counted or given
              to a bulk action, and one that a filter of your own hides comes back selected.{' '}
              <InlineCode>state.selection</InlineCode> keeps the ids of both, so clear the deleted
              ones there if you act on it, or have several server pages, where the table can&apos;t
              know that a row is gone. <InlineCode>selectionMode=&quot;single&quot;</InlineCode>{' '}
              selects one row over all pages.
            </li>
            <li>
              A date filter goes by the day the cell shows: the reader&apos;s day for a time stored
              in UTC. A column with its own <InlineCode>format</InlineCode> goes by the day its
              stored text starts with, or the reader&apos;s day for a <InlineCode>Date</InlineCode>;
              one with only a <InlineCode>cell</InlineCode> that shows another time zone&apos;s day
              needs a <InlineCode>format</InlineCode> too. In server mode the filter is a plain day
              (<InlineCode>2026-12-24</InlineCode>), so send the reader&apos;s time zone with it if
              your data has times.
            </li>
            <li>
              Below <InlineCode>compactBelow</InlineCode> of its own width the table becomes a list,
              through a container query, so the server&apos;s HTML is right. Each row shows its row
              header, with the next column that isn&apos;t end-aligned as supporting text; a table
              of figures with no such column lists every other column&apos;s name and value instead.{' '}
              <InlineCode>renderCompactRow</InlineCode> chooses what each row shows, and selection
              and actions carry over. Where a row&apos;s text can take three lines or more, answer
              with <InlineCode>verticalAlign: &apos;top&apos;</InlineCode>, so the leading content
              and the actions stay beside the first lines. A row can&apos;t tell how many lines its
              text takes, so they stay in the middle without it.
            </li>
            <li>
              <InlineCode>useDataTable</InlineCode> and the <InlineCode>DataTable*</InlineCode>{' '}
              parts compose the same pieces differently: pass the hook&apos;s result to each part as{' '}
              <InlineCode>table</InlineCode>.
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
          Set the tokens below on the table or any ancestor. Its fields, buttons and menus are the
          core&apos;s, so they keep their own tokens. Style each part with{' '}
          <InlineCode>classNames</InlineCode>: <CodeList names={SLOTS} />.
        </p>
        <TokenTable set={dataTableTokenSet} caption="DataTable tokens" />
      </section>
    ),
  };
}
