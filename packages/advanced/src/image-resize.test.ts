// @vitest-environment jsdom
import { createEditor, type DocJSON, type Editor, type NodeJSON } from '@writeon/core'
import { undo } from '@writeon/core/commands'
import { basic } from '@writeon/core/presets'
import { NodeSelection } from 'prosemirror-state'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { activeImageScale, advancedSchema, imageResize, resizeImage } from './index'

const editors: Editor[] = []
beforeEach(() => {
  // jsdom loads no images: give every <img> a natural size of 800 × 600.
  vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(800)
  vi.spyOn(HTMLImageElement.prototype, 'naturalHeight', 'get').mockReturnValue(600)
})
afterEach(() => {
  for (const e of editors.splice(0)) e.destroy()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

const docOf = (...content: NodeJSON[]): DocJSON => ({ type: 'doc', schemaVersion: 1, content })
const img = (attrs: Record<string, unknown> = {}): NodeJSON => ({
  type: 'image',
  attrs: { src: '/a.png', alt: 'A cat', title: null, width: null, height: null, ...attrs },
})
const p = (text: string): NodeJSON => ({ type: 'paragraph', content: [{ type: 'text', text }] })

function setup(content: DocJSON, resize = true): Editor {
  const element = document.createElement('div')
  document.body.append(element)
  const editor = createEditor({
    extensions: [...basic(), advancedSchema(), ...(resize ? [imageResize()] : [])],
    content,
    element,
    label: 'Editor',
  })
  editors.push(editor)
  return editor
}

const IMAGE = 3 // after the paragraph 'x'
const selectImage = (editor: Editor, pos = IMAGE): void => {
  const { state } = editor.pm
  editor.pm.view!.dispatch(state.tr.setSelection(NodeSelection.create(state.doc, pos)))
}
const imageAttrs = (editor: Editor) => editor.pm.state.doc.child(1).attrs

describe('resizeImage()', () => {
  it('sets width and height to a fraction of the natural size', () => {
    const editor = setup(docOf(p('x'), img(), p('after')))
    selectImage(editor)
    expect(editor.run(resizeImage(0.5))).toBe(true)
    expect(imageAttrs(editor)).toMatchObject({ width: 400, height: 300, alt: 'A cat' })
    expect(editor.run(resizeImage(1))).toBe(true)
    expect(imageAttrs(editor)).toMatchObject({ width: 800, height: 600 })
  })

  it('works without imageResize() too (the <img> is the node itself)', () => {
    const editor = setup(docOf(p('x'), img(), p('after')), false)
    selectImage(editor)
    expect(editor.run(resizeImage(0.25))).toBe(true)
    expect(imageAttrs(editor)).toMatchObject({ width: 200, height: 150 })
  })

  it('is one undo step', () => {
    const editor = setup(docOf(p('x'), img({ width: 100, height: 75 }), p('after')))
    selectImage(editor)
    editor.run(resizeImage(0.75))
    expect(imageAttrs(editor)).toMatchObject({ width: 600, height: 450 })
    editor.run(undo())
    expect(imageAttrs(editor)).toMatchObject({ width: 100, height: 75 })
  })

  it('refuses without a selected image, a loaded image or a positive scale', () => {
    const editor = setup(docOf(p('x'), img(), p('after')))
    expect(editor.can(resizeImage(0.5))).toBe(false) // text selection
    selectImage(editor)
    expect(editor.can(resizeImage(0))).toBe(false)
    expect(editor.can(resizeImage(Number.NaN))).toBe(false)
    vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(0)
    expect(editor.can(resizeImage(0.5))).toBe(false) // still loading
  })

  it('keeps the size within what the schema accepts', () => {
    const editor = setup(docOf(p('x'), img(), p('after')))
    selectImage(editor)
    editor.run(resizeImage(0.0001))
    expect(imageAttrs(editor)).toMatchObject({ width: 1, height: 1 })
    editor.run(resizeImage(1000))
    expect(imageAttrs(editor)).toMatchObject({ width: 20000, height: 20000 })
  })
})

describe('activeImageScale()', () => {
  it('is the width as a fraction of the natural width', () => {
    const editor = setup(docOf(p('x'), img({ width: 400, height: 300 }), p('after')))
    expect(activeImageScale(editor)).toBeNull() // not selected
    selectImage(editor)
    expect(activeImageScale(editor)).toBe(0.5)
    editor.run(resizeImage(0.75))
    expect(activeImageScale(editor)).toBe(0.75)
  })

  it('is null for an image without a width', () => {
    const editor = setup(docOf(p('x'), img(), p('after')))
    selectImage(editor)
    expect(activeImageScale(editor)).toBeNull()
  })
})

describe('imageResize() view', () => {
  it('wraps the <img> with a hidden handle and keeps every attribute', () => {
    const editor = setup(docOf(p('x'), img({ alt: null, width: 400, height: 300 }), p('after')))
    const wrap = editor.pm.view!.dom.querySelector('.writeon-image')!
    const image = wrap.querySelector('img')!
    expect(image.getAttribute('src')).toBe('/a.png')
    expect(image.getAttribute('width')).toBe('400')
    expect(image.getAttribute('data-alt-missing')).toBe('true')
    const handles = Array.from(wrap.querySelectorAll('.writeon-image-handle'))
    expect(handles.map((h) => h.getAttribute('data-handle'))).toEqual([
      'nw',
      'ne',
      'sw',
      'se',
      'w',
      'e',
    ])
    for (const h of handles) expect(h.getAttribute('aria-hidden')).toBe('true')
    expect(wrap.querySelector('.writeon-image-size')!.getAttribute('aria-hidden')).toBe('true')
    expect(wrap.getAttribute('contenteditable')).toBe('false')
    // Draggable like a bare <img>, so a click on the selected image keeps it selected.
    expect((wrap as HTMLElement).draggable).toBe(true)
  })

  it('updates the same <img> when attributes change', () => {
    const editor = setup(docOf(p('x'), img({ alt: null }), p('after')))
    const image = editor.pm.view!.dom.querySelector('img')!
    selectImage(editor)
    editor.run(resizeImage(0.5))
    expect(editor.pm.view!.dom.querySelector('img')).toBe(image)
    expect(image.getAttribute('width')).toBe('400')
    expect(image.getAttribute('height')).toBe('300')
    expect(image.hasAttribute('data-alt-missing')).toBe(true)
  })

  it('restores the natural size on a double-click on a handle, in one undo step', () => {
    const editor = setup(docOf(p('x'), img({ width: 200, height: 150 }), p('after')))
    const handle = editor.pm.view!.dom.querySelector('[data-handle="nw"]')!
    handle.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }))
    expect(imageAttrs(editor)).toMatchObject({ width: 800, height: 600 })
    expect(editor.pm.state.selection).toBeInstanceOf(NodeSelection)
    editor.run(undo())
    expect(imageAttrs(editor)).toMatchObject({ width: 200, height: 150 })
  })

  it('does nothing on a double-click while read-only', () => {
    const editor = setup(docOf(p('x'), img({ width: 200, height: 150 }), p('after')))
    editor.setEditable(false)
    const handle = editor.pm.view!.dom.querySelector('[data-handle="se"]')!
    handle.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }))
    expect(imageAttrs(editor)).toMatchObject({ width: 200, height: 150 })
  })

  it('leaves the HTML output unchanged', () => {
    const editor = setup(docOf(p('x'), img({ width: 400, height: 300 }), p('after')))
    expect(editor.getJSON()).toEqual(docOf(p('x'), img({ width: 400, height: 300 }), p('after')))
  })
})
