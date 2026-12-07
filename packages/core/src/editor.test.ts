// @vitest-environment jsdom
import { toggleMark } from 'prosemirror-commands'
import { history, redo, undo } from 'prosemirror-history'
import { AllSelection, type Command as PMCommand } from 'prosemirror-state'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createEditor } from './editor'
import { defineExtension } from './extension'
import type { Command, DocJSON, Editor, Extension } from './types'

// Minimal test extensions. The real ones arrive with the basic preset.
const bold = defineExtension(() => ({
  name: 'bold',
  marks: { bold: { parseDOM: [{ tag: 'strong' }], toDOM: () => ['strong', 0] } },
  keymap: ({ schema }) => ({ 'Mod-b': toggleMark(schema.marks.bold as never) }),
}))
const heading = defineExtension(() => ({
  name: 'heading',
  nodes: {
    heading: {
      attrs: { level: { default: 1 } },
      content: 'inline*',
      group: 'block',
      toDOM: (node) => [`h${node.attrs.level}`, 0],
    },
  },
}))
const historyExt = defineExtension(() => ({
  name: 'history',
  plugins: () => [history()],
}))

const toggleBold = (): Command => (state, dispatch, view) =>
  toggleMark(state.schema.marks.bold as never)(state, dispatch, view)
const undoCmd = (): Command => undo as PMCommand
const redoCmd = (): Command => redo as PMCommand
const insertText =
  (text: string): Command =>
  (state, dispatch) => {
    dispatch?.(state.tr.insertText(text))
    return true
  }
const selectAll = (): Command => (state, dispatch) => {
  dispatch?.(state.tr.setSelection(new AllSelection(state.doc)))
  return true
}

const doc = (...texts: string[]): DocJSON => ({
  type: 'doc',
  schemaVersion: 1,
  content: texts.map((text) => ({ type: 'paragraph', content: [{ type: 'text', text }] })),
})

const editors: Editor[] = []
const make = (
  overrides: Partial<Parameters<typeof createEditor>[0]> = {},
  extensions: Extension[] = [bold(), heading(), historyExt()],
): Editor => {
  const editor = createEditor({ extensions, label: 'Test editor', ...overrides })
  editors.push(editor)
  return editor
}

afterEach(() => {
  for (const e of editors.splice(0)) e.destroy()
  document.body.innerHTML = ''
})

describe('createEditor: options', () => {
  it('requires a non-empty label', () => {
    expect(() => createEditor({ extensions: [], label: '' })).toThrow(/label/)
    expect(() => createEditor({ extensions: [], label: { labelledBy: ' ' } })).toThrow(/label/)
    // @ts-expect-error label is required
    expect(() => createEditor({ extensions: [] })).toThrow(/label/)
  })

  it('starts with an empty document', () => {
    const editor = make()
    expect(editor.isEmpty).toBe(true)
    expect(editor.getJSON()).toEqual({
      type: 'doc',
      schemaVersion: 1,
      content: [{ type: 'paragraph' }],
    })
  })

  it('loads DocJSON content and round-trips it', () => {
    const editor = make({ content: doc('Salom', 'Dunyo') })
    expect(editor.getJSON()).toEqual(doc('Salom', 'Dunyo'))
    expect(editor.isEmpty).toBe(false)
  })

  it('rejects content that is not DocJSON', () => {
    expect(() => make({ content: '<p>hi</p>' as never })).toThrow(/DocJSON/)
    expect(() =>
      make({ content: { type: 'doc', schemaVersion: 1, content: [{ type: 'nope' }] } }),
    ).toThrow()
  })
})

describe('extensions', () => {
  it('accepts a readonly (frozen) list and never changes it', async () => {
    const list: readonly Extension[] = Object.freeze([bold()])
    const editor = createEditor({ extensions: list, label: 'Text' })
    await editor.extend([defineExtension(() => ({ name: 'later' }))()])
    expect(list).toHaveLength(1)
    editor.destroy()
  })

  it('rejects duplicate names', () => {
    expect(() => make({}, [bold(), bold()])).toThrow(/Duplicate extension "bold"/)
  })

  it('reports missing requirements', () => {
    const needsBold = defineExtension(() => ({ name: 'needs-bold', requires: ['bold'] }))
    expect(() => make({}, [needsBold()])).toThrow(/requires "bold"/)
  })

  it('rejects two extensions defining the same node', () => {
    const other = defineExtension(() => ({
      name: 'other',
      nodes: { heading: { content: 'text*' } },
    }))
    expect(() => make({}, [heading(), other()])).toThrow(/Node "heading" is defined by both/)
  })

  it('puts marks marked outermost first, so they wrap the others', () => {
    const highlight = defineExtension(() => ({
      name: 'highlight',
      marks: { highlight: { outermost: true, toDOM: () => ['mark', 0] } },
    }))
    const editor = make({}, [bold(), highlight()])
    expect(Object.keys(editor.pm.state.schema.marks)).toEqual(['highlight', 'bold'])
    editor.destroy()
  })

  it('passes options to the factory', () => {
    const named = defineExtension((options: { id: string }) => ({ name: options.id }))
    expect(named({ id: 'x' }).name).toBe('x')
  })
})

describe('mounting and accessibility', () => {
  it('sets textbox semantics and the accessible name', () => {
    const el = document.createElement('div')
    document.body.append(el)
    make({ element: el, placeholder: 'Write…' })
    expect(el.getAttribute('contenteditable')).toBe('true')
    expect(el.getAttribute('role')).toBe('textbox')
    expect(el.getAttribute('aria-multiline')).toBe('true')
    expect(el.getAttribute('aria-label')).toBe('Test editor')
    expect(el.getAttribute('aria-placeholder')).toBe('Write…')
    expect(el.querySelector('p')?.getAttribute('data-placeholder')).toBe('Write…')
  })

  it('supports aria-labelledby', () => {
    const el = document.createElement('div')
    make({ element: el, label: { labelledBy: 'title-id' } })
    expect(el.getAttribute('aria-labelledby')).toBe('title-id')
    expect(el.hasAttribute('aria-label')).toBe(false)
  })

  it('marks read-only editors', () => {
    const el = document.createElement('div')
    const editor = make({ element: el, editable: false })
    expect(el.getAttribute('contenteditable')).toBe('false')
    expect(el.getAttribute('aria-readonly')).toBe('true')
    editor.setEditable(true)
    expect(el.getAttribute('contenteditable')).toBe('true')
    expect(el.hasAttribute('aria-readonly')).toBe(false)
  })

  it('keeps the document across unmount and mount', () => {
    const a = document.createElement('div')
    const b = document.createElement('div')
    const editor = make({ element: a, content: doc('kept') })
    editor.unmount()
    editor.run(insertText('!'))
    editor.mount(b)
    expect(b.textContent).toBe('!kept')
    expect(() => editor.mount(a)).toThrow(/already mounted/)
  })

  it('handles keymaps from extensions', () => {
    const el = document.createElement('div')
    document.body.append(el)
    const editor = make({ element: el, content: doc('text') })
    editor.run(selectAll())
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'b', ctrlKey: true }))
    expect(editor.isActive('bold')).toBe(true)
  })
})

describe('commands', () => {
  it('run applies, can only checks', () => {
    const editor = make({ content: doc('text') })
    editor.run(selectAll())
    expect(editor.can(toggleBold())).toBe(true)
    expect(editor.isActive('bold')).toBe(false)
    expect(editor.run(toggleBold())).toBe(true)
    expect(editor.isActive('bold')).toBe(true)
  })

  it('calls onChange only when the document changes', () => {
    const onChange = vi.fn()
    const editor = make({ content: doc('text'), onChange })
    editor.run(selectAll())
    expect(onChange).not.toHaveBeenCalled()
    editor.run(insertText('x'))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(editor)
  })

  it('transaction groups commands into one undo step', () => {
    const editor = make({ content: doc('a') })
    const ok = editor.transaction((tx) => {
      tx.run(insertText('1'))
      tx.run(insertText('2'))
    })
    expect(ok).toBe(true)
    expect(editor.getJSON()).toEqual(doc('12a'))
    editor.run(undoCmd())
    expect(editor.getJSON()).toEqual(doc('a'))
    editor.run(redoCmd())
    expect(editor.getJSON()).toEqual(doc('12a'))
  })

  it('transaction applies nothing when a command fails', () => {
    const onChange = vi.fn()
    const editor = make({ content: doc('a'), onChange })
    const fail: Command = () => false
    const ok = editor.transaction((tx) => {
      tx.run(insertText('1'))
      tx.run(fail)
    })
    expect(ok).toBe(false)
    expect(editor.getJSON()).toEqual(doc('a'))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('isActive matches node attributes', () => {
    const editor = make({
      content: {
        type: 'doc',
        schemaVersion: 1,
        content: [{ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'H' }] }],
      },
    })
    expect(editor.isActive('heading')).toBe(true)
    expect(editor.isActive('heading', { level: 2 })).toBe(true)
    expect(editor.isActive('heading', { level: 3 })).toBe(false)
    expect(editor.isActive('unknown')).toBe(false)
  })
})

describe('content', () => {
  it('setContent replaces without adding history by default', () => {
    const editor = make({ content: doc('old') })
    editor.setContent(doc('new'))
    expect(editor.getJSON()).toEqual(doc('new'))
    expect(editor.getSnapshot().canUndo).toBe(false)
    editor.setContent(doc('newer'), { addToHistory: true })
    expect(editor.getSnapshot().canUndo).toBe(true)
  })
})

describe('snapshot and subscribe', () => {
  it('returns the same snapshot until something changes', () => {
    const editor = make({ content: doc('text') })
    const a = editor.getSnapshot()
    expect(editor.getSnapshot()).toBe(a)
    editor.run(insertText('x'))
    const b = editor.getSnapshot()
    expect(b).not.toBe(a)
    expect(b.version).toBeGreaterThan(a.version)
    expect(Object.isFrozen(b)).toBe(true)
  })

  it('reports marks, block, history and emptiness', () => {
    const editor = make({ content: doc('text') })
    editor.run(selectAll())
    editor.run(toggleBold())
    const s = editor.getSnapshot()
    expect(s.marks.has('bold')).toBe(true)
    expect(s.block.type).toBe('paragraph')
    expect(s.canUndo).toBe(true)
    expect(s.canRedo).toBe(false)
    expect(s.empty).toBe(false)
    expect(s.editable).toBe(true)
  })

  it('batches notifications per microtask', async () => {
    const editor = make()
    const listener = vi.fn()
    const off = editor.subscribe(listener)
    editor.run(insertText('a'))
    editor.run(insertText('b'))
    expect(listener).not.toHaveBeenCalled()
    await Promise.resolve()
    expect(listener).toHaveBeenCalledTimes(1)
    off()
    editor.run(insertText('c'))
    await Promise.resolve()
    expect(listener).toHaveBeenCalledTimes(1)
  })
})

describe('destroy', () => {
  it('cleans up and refuses further use', () => {
    const el = document.createElement('div')
    const editor = make({ element: el })
    expect(editor.isDestroyed).toBe(false)
    editor.destroy()
    expect(editor.isDestroyed).toBe(true)
    expect(el.hasAttribute('role')).toBe(false)
    expect(() => editor.run(insertText('x'))).toThrow(/destroyed/)
    expect(() => editor.destroy()).not.toThrow()
  })
})
