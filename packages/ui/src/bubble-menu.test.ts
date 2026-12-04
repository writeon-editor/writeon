// @vitest-environment jsdom
import { advancedSchema } from '@writeon/advanced/schema'
import { createEditor, type DocJSON, type Editor, type NodeJSON } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import { NodeSelection, TextSelection } from 'prosemirror-state'
import { afterEach, describe, expect, it } from 'vitest'
import { type BubbleMenu, type BubbleMenuOptions, createBubbleMenu } from './bubble-menu'
import { applyProps } from './dom'

const editors: Editor[] = []
const offs: (() => void)[] = []
afterEach(() => {
  for (const off of offs.splice(0)) off()
  for (const e of editors.splice(0)) e.destroy()
  document.body.innerHTML = ''
})

const p = (text: string): NodeJSON => ({ type: 'paragraph', content: [{ type: 'text', text }] })
const docOf = (...content: NodeJSON[]): DocJSON => ({ type: 'doc', schemaVersion: 1, content })
const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0))
const settle = async (): Promise<void> => {
  await tick()
  await tick()
}

function setup(content = docOf(p('hello world')), options: BubbleMenuOptions = {}) {
  const element = document.createElement('div')
  document.body.append(element)
  const editor = createEditor({
    extensions: [...basic(), advancedSchema()],
    content,
    label: 'Text',
    element,
  })
  editors.push(editor)
  const bubble = createBubbleMenu(editor, { idPrefix: 'bubble', ...options })
  // A rendered bubble with two buttons, kept in sync like a framework would.
  const root = document.createElement('div')
  const first = document.createElement('button')
  const second = document.createElement('button')
  root.append(first, second)
  document.body.append(root)
  const render = (): void => applyProps(root, bubble.getBubbleProps())
  offs.push(bubble.subscribe(render))
  render()
  return { editor, bubble, root, first, second }
}

function select(editor: Editor, from: number, to: number): void {
  const view = editor.pm.view
  if (!view) throw new Error('not mounted')
  view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, from, to)))
}

const isOpen = (bubble: BubbleMenu): boolean => bubble.getState().open

describe('createBubbleMenu', () => {
  it('opens for a text selection in the focused editor only', async () => {
    const { editor, bubble } = setup()
    editor.focus()
    await settle()
    expect(isOpen(bubble)).toBe(false) // empty selection
    select(editor, 1, 6)
    await settle()
    expect(isOpen(bubble)).toBe(true)
    editor.setEditable(false)
    await settle()
    expect(isOpen(bubble)).toBe(false)
  })

  it('waits until the pointer has finished selecting', async () => {
    const { editor, bubble } = setup()
    editor.focus()
    editor.pm.view?.dom.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    select(editor, 1, 6)
    await settle()
    expect(isOpen(bubble)).toBe(false)
    document.dispatchEvent(new Event('pointerup', { bubbles: true }))
    await settle()
    expect(isOpen(bubble)).toBe(true)
  })

  it('ignores node selections, code blocks and shouldShow', async () => {
    const image = { type: 'image', attrs: { src: '/a.png', alt: 'a' } }
    const code = {
      type: 'codeBlock',
      attrs: { language: null },
      content: [{ type: 'text', text: 'let a' }],
    }
    const { editor, bubble } = setup(docOf(image as NodeJSON, code as NodeJSON, p('text')))
    editor.focus()
    const view = editor.pm.view
    view?.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, 0)))
    await settle()
    expect(isOpen(bubble)).toBe(false)
    select(editor, 2, 5) // inside the code block
    await settle()
    expect(isOpen(bubble)).toBe(false)

    const other = setup(docOf(p('hello')), { shouldShow: () => false })
    other.editor.focus()
    select(other.editor, 1, 4)
    await settle()
    expect(isOpen(other.bubble)).toBe(false)
  })

  it('stays open while focus moves into it, closes when focus leaves both', async () => {
    const { editor, bubble, first } = setup()
    editor.focus()
    select(editor, 1, 6)
    await settle()
    first.focus()
    await settle()
    expect(isOpen(bubble)).toBe(true)
    first.blur()
    await settle()
    expect(isOpen(bubble)).toBe(false)
  })

  it('is reached with Alt-F10 and left with Escape, which keeps the selection', async () => {
    const { editor, bubble, root, first } = setup()
    editor.focus()
    select(editor, 1, 6)
    await settle()
    editor.pm.view?.dom.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'F10', altKey: true, bubbles: true, cancelable: true }),
    )
    expect(document.activeElement).toBe(first)
    root.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    )
    await settle()
    expect(isOpen(bubble)).toBe(false)
    expect(editor.pm.state.selection.from).toBe(1)
    expect(editor.pm.state.selection.to).toBe(6)
    // A new selection shows it again.
    select(editor, 1, 4)
    await settle()
    expect(isOpen(bubble)).toBe(true)
  })

  it('keeps the editor selection when a button is pressed', () => {
    const { root, first } = setup()
    const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    first.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(root.getAttribute('id')).toBe('bubble')
  })

  it('gives a reference rectangle for positioning', async () => {
    const { editor, bubble } = setup()
    select(editor, 1, 6)
    const rect = bubble.reference.getBoundingClientRect()
    expect(typeof rect.top).toBe('number')
    expect(bubble.reference.contextElement).toBe(editor.pm.view?.dom)
  })
})

describe('createBubbleMenu({ node })', () => {
  const image: NodeJSON = {
    type: 'image',
    attrs: { src: '/a.png', alt: 'A cat', title: null, width: 200, height: 150 },
  }
  const selectNode = (editor: Editor, pos: number): void => {
    const view = editor.pm.view
    if (!view) throw new Error('not mounted')
    view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, pos)))
  }

  it('opens for a selected node of that type, not for text', async () => {
    const { editor, bubble } = setup(docOf(p('hello'), image, p('after')), { node: 'image' })
    editor.focus()
    select(editor, 1, 4)
    await settle()
    expect(isOpen(bubble)).toBe(false)
    selectNode(editor, 7)
    await settle()
    expect(isOpen(bubble)).toBe(true)
    select(editor, 10, 10)
    await settle()
    expect(isOpen(bubble)).toBe(false)
  })

  it('is placed at the node', async () => {
    const { editor, bubble } = setup(docOf(p('hello'), image), { node: 'image' })
    editor.focus()
    selectNode(editor, 7)
    await settle()
    const dom = editor.pm.view?.nodeDOM(7) as HTMLElement
    dom.getBoundingClientRect = () =>
      ({
        x: 10,
        y: 20,
        top: 20,
        left: 10,
        right: 210,
        bottom: 170,
        width: 200,
        height: 150,
      }) as DOMRect
    expect(bubble.reference.getBoundingClientRect()).toMatchObject({
      top: 20,
      left: 10,
      width: 200,
    })
  })

  it('shows again when the node is pressed after Escape', async () => {
    const { editor, bubble } = setup(docOf(p('hello'), image), { node: 'image' })
    editor.focus()
    selectNode(editor, 7)
    await settle()
    bubble.dismiss()
    await settle()
    expect(isOpen(bubble)).toBe(false)
    const dom = editor.pm.view?.nodeDOM(7) as HTMLElement
    dom.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    document.dispatchEvent(new Event('pointerup', { bubbles: true }))
    await settle()
    expect(isOpen(bubble)).toBe(true)
  })

  it('stays closed while read-only', async () => {
    const { editor, bubble } = setup(docOf(p('hello'), image), { node: 'image' })
    editor.focus()
    selectNode(editor, 7)
    editor.setEditable(false)
    await settle()
    expect(isOpen(bubble)).toBe(false)
  })
})
