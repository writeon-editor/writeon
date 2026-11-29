import type { Command } from '@mfsv-rte/core'
import { defineExtension, type Extension } from '@mfsv-rte/core/extension'
import { Fragment, type Node as PMNode } from 'prosemirror-model'
import { TextSelection } from 'prosemirror-state'
import {
  goToNextCell,
  isInTable,
  addColumnAfter as pmAddColumnAfter,
  addColumnBefore as pmAddColumnBefore,
  addRowAfter as pmAddRowAfter,
  addRowBefore as pmAddRowBefore,
  deleteColumn as pmDeleteColumn,
  deleteRow as pmDeleteRow,
  deleteTable as pmDeleteTable,
  mergeCells as pmMergeCells,
  splitCell as pmSplitCell,
  toggleHeaderRow as pmToggleHeaderRow,
  tableEditing,
} from 'prosemirror-tables'

/** Options for `insertTable()`. */
export interface InsertTableOptions {
  /** Default 3. */
  rows?: number
  /** Default 3. */
  cols?: number
  /** First row as header cells (`<th>`). Default true: tables need headers for screen readers. */
  withHeaderRow?: boolean
}

/**
 * Insert an empty table at the selection and put the cursor in its first
 * cell. Requires `advancedSchema()`.
 */
export function insertTable(options: InsertTableOptions = {}): Command {
  return (state, dispatch) => {
    const { table, tableRow, tableCell, tableHeader, paragraph } = state.schema.nodes
    if (!table || !tableRow || !tableCell || !tableHeader || !paragraph) return false
    if (isInTable(state)) return false // no tables inside tables
    const rows = clamp(options.rows ?? 3, 1, 100)
    const cols = clamp(options.cols ?? 3, 1, 50)
    const header = options.withHeaderRow ?? true
    const cell = (type: typeof tableCell): PMNode => type.createAndFill() as PMNode
    const rowNodes: PMNode[] = []
    for (let r = 0; r < rows; r++) {
      const type = header && r === 0 ? tableHeader : tableCell
      rowNodes.push(
        tableRow.create(null, Fragment.from(Array.from({ length: cols }, () => cell(type)))),
      )
    }
    const node = table.create(null, Fragment.from(rowNodes))
    if (dispatch) {
      // Just after the insertion point is inside the new table; the nearest
      // text position from there is its first cell.
      const offset = state.selection.from + 1
      const tr = state.tr.replaceSelectionWith(node)
      tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(offset, tr.doc.content.size))))
      dispatch(tr.scrollIntoView())
    }
    return true
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.floor(value)))
}

// prosemirror-tables commands, re-exported as factories like every other command.
const wrap =
  (command: Command): (() => Command) =>
  () =>
    command

/** Add a row above the current one. */
export const addRowBefore: () => Command = wrap(pmAddRowBefore)
/** Add a row below the current one. */
export const addRowAfter: () => Command = wrap(pmAddRowAfter)
/** Add a column left of the current one. */
export const addColumnBefore: () => Command = wrap(pmAddColumnBefore)
/** Add a column right of the current one. */
export const addColumnAfter: () => Command = wrap(pmAddColumnAfter)
/** Delete the current row(s). */
export const deleteRow: () => Command = wrap(pmDeleteRow)
/** Delete the current column(s). */
export const deleteColumn: () => Command = wrap(pmDeleteColumn)
/** Delete the whole table. */
export const deleteTable: () => Command = wrap(pmDeleteTable)
/** Merge the selected cells into one. */
export const mergeCells: () => Command = wrap(pmMergeCells)
/** Split a merged cell back into single cells. */
export const splitCell: () => Command = wrap(pmSplitCell)
/** Turn the first row into header cells (`<th>`) or back. */
export const toggleHeaderRow: () => Command = wrap(pmToggleHeaderRow)

/**
 * Table behaviour: cell selection (drag or Shift+arrows), Tab / Shift-Tab to
 * move between cells, and the table commands. Tab leaves the table from the
 * last cell as usual, so keyboard users are never trapped. Requires
 * `advancedSchema()`.
 */
export const table: () => Extension = /* @__PURE__ */ defineExtension(() => ({
  name: 'table',
  requires: ['advancedSchema'],
  // Default priority, after the list keymaps: in a list inside a cell, Tab
  // nests the item first; otherwise it moves to the next cell.
  keymap: () => ({
    Tab: goToNextCell(1),
    'Shift-Tab': goToNextCell(-1),
  }),
  plugins: () => [tableEditing()],
}))
