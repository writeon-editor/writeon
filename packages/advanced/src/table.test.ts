// @vitest-environment jsdom
import { createEditor, type DocJSON, type Editor, type NodeJSON } from '@mfsv-rte/core'
import { basic } from '@mfsv-rte/core/presets'
import { TextSelection } from 'prosemirror-state'
import { CellSelection } from 'prosemirror-tables'
import { afterEach, describe, expect, it } from 'vitest'
import {
  addColumnAfter,
  addRowAfter,
  advanced,
  advancedSchema,
  deleteColumn,
  deleteRow,
  deleteTable,
  insertTable,
  mergeCells,
  splitCell,
  toggleHeaderRow,
} from './index'

const editors: Editor[] = []
afterEach(() => {
  for (const e of editors.splice(0)) e.destroy()
  document.body.innerHTML = ''
})

const t = (text: string): NodeJSON => ({ type: 'text', text })
const p = (text?: string): NodeJSON =>
  text ? { type: 'paragraph', content: [t(text)] } : { type: 'paragraph' }
const docOf = (...content: NodeJSON[]): DocJSON => ({ type: 'doc', schemaVersion: 1, content })
const cell = (type: 'tableCell' | 'tableHeader', text?: string, attrs = {}): NodeJSON => ({
  type,
  attrs: { colspan: 1, rowspan: 1, colwidth: null, ...attrs },
  content: [p(text)],
})
const grid = (rows: string[][], header = true): NodeJSON => ({
  type: 'table',
  content: rows.map((cells, r) => ({
    type: 'tableRow',
    content: cells.map((text) =>
      cell(header && r === 0 ? 'tableHeader' : 'tableCell', text || undefined),
    ),
  })),
})

function setup(content: DocJSON, eager = true): Editor {
  const element = document.createElement('div')
  document.body.append(element)
  const editor = createEditor({
    extensions: [...basic(), advancedSchema(), ...(eager ? advanced() : [])],
    content,
    label: 'Text',
    element,
  })
  editors.push(editor)
  return editor
}

// Position just inside the text of cell (row, col) of the first table.
function cellPos(editor: Editor, row: number, col: number): number {
  let found = -1
  let r = -1
  editor.pm.state.doc.descendants((node, pos) => {
    if (found !== -1) return false
    if (node.type.name === 'tableRow') {
      r++
      if (r === row) {
        let c = 0
        node.forEach((child, offset) => {
          if (c++ === col) found = pos + 1 + offset + 2
        })
      }
      return false
    }
    return true
  })
  return found
}

function cursorIn(editor: Editor, row: number, col: number): void {
  const view = editor.pm.view
  if (!view) throw new Error('not mounted')
  view.dispatch(
    view.state.tr.setSelection(TextSelection.create(view.state.doc, cellPos(editor, row, col))),
  )
}

function tab(editor: Editor, shift = false): boolean {
  const event = new KeyboardEvent('keydown', {
    key: 'Tab',
    shiftKey: shift,
    bubbles: true,
    cancelable: true,
  })
  editor.pm.view?.dom.dispatchEvent(event)
  return event.defaultPrevented
}

const cellText = (editor: Editor): string[][] => {
  const rows: string[][] = []
  editor.pm.state.doc.descendants((node) => {
    if (node.type.name === 'tableRow') {
      const cells: string[] = []
      node.forEach((c) => {
        cells.push(c.textContent)
      })
      rows.push(cells)
      return false
    }
    return true
  })
  return rows
}

describe('insertTable', () => {
  it('inserts a table with a header row and puts the cursor in the first cell', () => {
    const editor = setup(docOf(p()))
    expect(editor.run(insertTable({ rows: 2, cols: 2 }))).toBe(true)
    expect(editor.getJSON().content[0]).toEqual(
      grid([
        ['', ''],
        ['', ''],
      ]),
    )
    expect(editor.pm.state.selection.$from.parent.type.name).toBe('paragraph')
    expect(editor.pm.state.selection.$from.node(-1).type.name).toBe('tableHeader')
  })

  it('does not nest tables', () => {
    const editor = setup(docOf(grid([['a']])))
    cursorIn(editor, 0, 0)
    expect(editor.can(insertTable())).toBe(false)
  })
})

describe('table behaviour', () => {
  it('moves between cells with Tab and leaves the table from the last cell', () => {
    const editor = setup(
      docOf(
        grid([
          ['a', 'b'],
          ['c', 'd'],
        ]),
        p('after'),
      ),
    )
    cursorIn(editor, 0, 0)
    expect(tab(editor)).toBe(true)
    expect(editor.pm.state.selection.$from.parent.textContent).toBe('b')
    expect(tab(editor, true)).toBe(true)
    expect(editor.pm.state.selection.$from.parent.textContent).toBe('a')
    cursorIn(editor, 1, 1)
    // Not handled: the browser moves focus on, no keyboard trap.
    expect(tab(editor)).toBe(false)
  })

  it('adds and deletes rows and columns', () => {
    const editor = setup(
      docOf(
        grid([
          ['a', 'b'],
          ['c', 'd'],
        ]),
      ),
    )
    cursorIn(editor, 1, 0)
    editor.run(addRowAfter())
    editor.run(addColumnAfter())
    expect(cellText(editor)).toEqual([
      ['a', '', 'b'],
      ['c', '', 'd'],
      ['', '', ''],
    ])
    cursorIn(editor, 2, 0)
    editor.run(deleteRow())
    cursorIn(editor, 0, 1)
    editor.run(deleteColumn())
    expect(cellText(editor)).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ])
  })

  it('merges and splits cells', () => {
    const editor = setup(
      docOf(
        grid([
          ['a', 'b'],
          ['c', 'd'],
        ]),
      ),
    )
    const view = editor.pm.view
    if (!view) throw new Error('not mounted')
    const $a = view.state.doc.resolve(cellPos(editor, 1, 0) - 2)
    const $b = view.state.doc.resolve(cellPos(editor, 1, 1) - 2)
    view.dispatch(view.state.tr.setSelection(new CellSelection($a, $b)))
    expect(editor.run(mergeCells())).toBe(true)
    const merged = editor.pm.state.doc.firstChild?.child(1).firstChild
    expect(merged?.attrs.colspan).toBe(2)
    cursorIn(editor, 1, 0)
    expect(editor.run(splitCell())).toBe(true)
    expect(editor.pm.state.doc.firstChild?.child(1).childCount).toBe(2)
  })

  it('toggles the header row and deletes the table', () => {
    const editor = setup(docOf(grid([['a'], ['b']]), p('x')))
    cursorIn(editor, 0, 0)
    editor.run(toggleHeaderRow())
    expect(editor.pm.state.doc.firstChild?.firstChild?.firstChild?.type.name).toBe('tableCell')
    editor.run(deleteTable())
    expect(editor.getJSON().content).toEqual([p('x')])
  })

  it('shows tables in basic mode (schema only)', () => {
    const editor = setup(
      docOf(
        grid([
          ['Name', 'Role'],
          ['Ali', 'Dev'],
        ]),
      ),
      false,
    )
    const dom = editor.pm.view?.dom as HTMLElement
    expect(dom.querySelectorAll('th')).toHaveLength(2)
    expect(dom.querySelector('td')?.textContent).toBe('Ali')
  })
})
