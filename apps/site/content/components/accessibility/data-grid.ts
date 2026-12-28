import type { ComponentAccessibility } from './types';

export const dataGrid: ComponentAccessibility = {
  keyboard: [
    {
      keys: ['Tab'],
      action:
        'Moves into and out of the grid, which is one tab stop, with controls in its cells too.',
    },
    { keys: ['Arrow keys'], action: 'Move between cells, including headers and row headers.' },
    { keys: ['Page Up', 'Page Down'], action: 'Move by a screenful of rows.' },
    { keys: ['Home', 'End'], action: 'Move to the row’s start or end.' },
    { keys: ['Ctrl + Home', 'Ctrl + End'], action: 'Move to the grid’s first or last cell.' },
    { keys: ['Shift + Arrow keys'], action: 'Extends the selected range.' },
    { keys: ['Enter', 'F2'], action: 'Edits the cell.' },
    { keys: ['Enter', 'Tab'], action: 'Commits and moves down or across.', where: 'While editing' },
    {
      keys: ['Enter'],
      action: 'Goes to its first link, button or field.',
      where: 'On a row header, or a cell that can’t be edited',
    },
    {
      keys: ['Alt + Enter'],
      action: 'Goes to the first link, button or field in any cell (Option + Enter on a Mac).',
    },
    {
      keys: ['Tab', 'Shift + Tab'],
      action:
        'Goes to the next or the previous one in the cell. Tab after the last leaves the grid; Shift + Tab before the first goes back to the cell.',
      where: 'On a control in a cell',
    },
    { keys: ['Escape'], action: 'Goes back to the cell.', where: 'On a control in a cell' },
    { keys: ['Escape'], action: 'Cancels an edit, or clears the range.' },
    { keys: ['Delete', 'Backspace'], action: 'Clears the selected cells.' },
    { keys: ['Ctrl + A'], action: 'Selects every cell.' },
    { keys: ['Ctrl + C', 'Ctrl + V'], action: 'Copy and paste as tab-separated text.' },
  ],
  keyboardNotes: [
    'Typing starts an edit with the character typed, also with AltGr, or Option on a Mac.',
    'Typing, Enter, F2, Delete and a paste bring the active cell into view first if it was scrolled away.',
    'An Escape used in the grid doesn’t close a dialog around it; the next one does.',
    'After an edit is cut off by a removed row or a hidden column, Delete and Backspace do nothing in the cell that took its place, until the person moves on.',
    'Left and Right mirror in right to left.',
  ],
  screenReader: {
    role: 'A `grid` with `row`, `columnheader`, `rowheader` and `gridcell`, with `aria-rowindex` and `aria-colindex` on each.',
    name: 'From `aria-label` or `aria-labelledby`, which the types require.',
    states:
      '`aria-rowcount` and `aria-colcount` carry the true size. Cells expose `aria-selected`, `aria-invalid` and `aria-readonly`, and an invalid cell is described by its message. A cell with waiting text is described as "Unsaved text" (`labels.unsavedText`), after that message if it has one.',
    notes: [
      'A cell’s state is an icon named by its label, so colour is never alone.',
      'Validation messages, pastes and a removed row whose text wasn’t saved are announced in a polite live region.',
      'A paste is announced once, with how many cells were pasted and how many refused.',
    ],
  },
  focus: [
    'The active cell keeps focus and the tab stop when it scrolls out of the rendered window.',
    'If rows or columns shrink under it, the active cell moves to one that exists, and keeps focus: a deleted row hands it to the cell in its place. An error, the loading rows or the empty state holds it until the rows are back, and the grid shows the focus ring meanwhile, in `--md-sys-focus-indicator-color` where the app sets it, else in `secondary`.',
    'After an edit is cut off, focus moves into the reopened editor only if it stayed in the grid, on the cell of the edit or the one that took its place. It never moves there from another cell, a control in a row header or elsewhere on the page.',
    'A finished edit returns focus to the cell, or the next one. One finished by a press leaves focus where it was pressed.',
  ],
  touchTarget: [
    'Rows are 48px tall at density 0 and lose 4px a density step.',
    'Editing happens in a field that fills the cell.',
  ],
  motion: { none: 'Nothing in the grid moves; its rows scroll with the page’s own scrolling.' },
  consumer: [
    'Give the grid a name, and every column a non-empty `header`.',
    'Set a `validate` message that says how to put the value right.',
    'Give every state from `getCellState` a `label`.',
    'Keep `rows` and `onCellChange` in step: the grid holds no data of its own.',
  ],
};
