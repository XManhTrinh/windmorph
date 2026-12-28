'use client';

import { DataTable, type ColumnDef } from '@windmorph/react-pro';
import { DataGrid, type DataGridColumn } from '@windmorph/react-pro/data-grid';
import { createElement } from 'react';
import { DENSITY_OPTIONS, type PlaygroundDescriptor, asDensity, loose } from './shared';

const DataTableAny = loose(DataTable);
const DataGridAny = loose(DataGrid);

interface Order {
  id: string;
  customer: string;
  city: string;
  total: number;
}

const ORDERS: Order[] = [
  { id: '1', customer: 'Alex Morgan', city: 'Lyon', total: 120 },
  { id: '2', customer: 'Sam Rivera', city: 'Munich', total: 86 },
  { id: '3', customer: 'Jo Bauer', city: 'Zagreb', total: 240 },
  { id: '4', customer: 'Noor Khan', city: 'Leeds', total: 54 },
];

const ORDER_COLUMNS: ColumnDef<Order>[] = [
  { id: 'customer', header: 'Customer', accessor: (row) => row.customer, rowHeader: true },
  { id: 'city', header: 'City', accessor: (row) => row.city },
  { id: 'total', header: 'Total', accessor: (row) => row.total, type: 'number' },
];

const GRID_COLUMNS: DataGridColumn<Order>[] = [
  { id: 'customer', header: 'Customer', accessor: (row) => row.customer },
  { id: 'city', header: 'City', accessor: (row) => row.city },
  { id: 'total', header: 'Total', accessor: (row) => row.total, type: 'number' },
];

const orderId = (row: Order) => row.id;

const SAMPLE_COLUMNS_CODE = `[
    { id: 'customer', header: 'Customer', accessor: (row) => row.customer, rowHeader: true },
    { id: 'total', header: 'Total', accessor: (row) => row.total, type: 'number' },
  ]`;
const GRID_COLUMNS_CODE = `[
    { id: 'customer', header: 'Customer', accessor: (row) => row.customer },
    { id: 'total', header: 'Total', accessor: (row) => row.total, type: 'number' },
  ]`;
const SAMPLE_ROWS_CODE = `[
    { id: '1', customer: 'Alex Morgan', total: 120 },
    { id: '2', customer: 'Sam Rivera', total: 86 },
  ]`;

/** The data table's and the data grid's playgrounds, which show the same orders. */
export const DATA_TABLES_DESCRIPTORS: Record<string, PlaygroundDescriptor> = {
  'data-table': {
    component: 'DataTable',
    importFrom: '@windmorph/react-pro',
    notRendered: {
      DataTableToolbar: 'A part `DataTable` composes for you.',
      DataTableView: 'A part `DataTable` composes for you.',
      DataTablePagination: 'A part `DataTable` composes for you.',
      DataTableFilterChips: 'A part `DataTable` composes for you.',
      DataTableFilterDialog: 'A part `DataTable` composes for you.',
      DataTableColumnSettings: 'A part `DataTable` composes for you.',
    },
    notControlled: {
      defaultState: 'A starting table state, as `state`.',
      compactBelow: 'Off in the narrow preview; the examples turn into a list on a narrow window.',
      maxHeight:
        'A height in px or any CSS length; the "Rows that scroll under the header" example sets 320.',
      filters:
        'Filter fields of your own; the "Search, sort, filter, columns and pages" example shows them.',
      actions: 'Buttons of your own for the toolbar.',
      empty: 'An `EmptyState` of your own, in place of the default.',
      mode: 'Server mode needs a backend; the "Data from a server" example shows it.',
      totalRows: 'Only for server mode; the "Data from a server" example shows it.',
      state: 'A controlled table state, which the "Data from a server" example shows.',
      pageSizes: 'A list of numbers, which the pagination offers.',
      chips: 'A list of chips of your own.',
      icons: 'Replacement icons, one per control.',
    },
    render: ({ density, ...props }) =>
      createElement(
        'div',
        { className: 'w-full' },
        createElement(DataTableAny, {
          ...props,
          'aria-label': 'Orders',
          columns: ORDER_COLUMNS,
          rows: ORDERS,
          getRowId: orderId,
          // The preview is narrow, and a table is what it's here to show.
          compactBelow: false,
          density: asDensity(density),
        }),
      ),
    defaultProps: {
      plain: false,
      selectionMode: 'none',
      maxSortLevels: 3,
      loading: false,
      density: 0,
    },
    surfacedProps: ['plain', 'selectionMode', 'maxSortLevels', 'loading', 'error', 'density'],
    controlKinds: { error: 'string', density: 'number' },
    enumOptions: DENSITY_OPTIONS,
    numberRanges: { maxSortLevels: { min: 1, max: 5, step: 1 } },
    codeSlots: {
      'aria-label': '"Orders"',
      compactBelow: 'false',
      columns: SAMPLE_COLUMNS_CODE,
      rows: SAMPLE_ROWS_CODE,
      getRowId: '(row) => row.id',
    },
  },
  'data-grid': {
    component: 'DataGrid',
    importFrom: '@windmorph/react-pro/data-grid',
    notControlled: {
      defaultSelection: 'A starting range, as `selection`.',
      rowHeight: 'Left to the `row-height` token, so density applies.',
      empty: 'An `EmptyState` of your own, in place of the default.',
      summaryRows:
        'A list of rows of your own; the "A row header, totals and cell states" example shows it.',
      selection: 'A controlled range, made by selecting in the preview.',
      icons: 'Replacement icons, one per control.',
    },
    render: ({ density, ...props }) =>
      createElement(
        'div',
        { className: 'w-full' },
        createElement(DataGridAny, {
          ...props,
          'aria-label': 'Orders',
          columns: GRID_COLUMNS,
          rows: ORDERS,
          getRowId: orderId,
          density: asDensity(density),
        }),
      ),
    defaultProps: {
      editable: false,
      height: 480,
      overscan: 4,
      loading: false,
      density: 0,
    },
    initialState: { editable: true, height: 280 },
    surfacedProps: ['editable', 'height', 'overscan', 'loading', 'error', 'density'],
    controlKinds: { height: 'number', error: 'string', density: 'number' },
    enumOptions: DENSITY_OPTIONS,
    numberRanges: {
      height: { min: 160, max: 480, step: 8 },
      overscan: { min: 0, max: 12, step: 1 },
    },
    codeSlots: {
      'aria-label': '"Orders"',
      columns: GRID_COLUMNS_CODE,
      rows: SAMPLE_ROWS_CODE,
      getRowId: '(row) => row.id',
    },
  },
};
