// @vitest-environment jsdom
import { createEditor, type DocJSON } from '@writeon/core'
import { defineExtension } from '@writeon/core/extension'
import { basic } from '@writeon/core/presets'
import { fromHTML, toHTML } from '@writeon/html'
import { toMarkdown } from '@writeon/markdown'
import { validate } from '@writeon/server'
import { TextSelection } from 'prosemirror-state'
import { describe, expect, it, vi } from 'vitest'
import {
  activeHighlight,
  activeTextAlign,
  canAlignText,
  fontFamilies,
  fontFamily,
  highlight,
  highlightColors,
  setFontFamily,
  setHighlight,
  setTextAlign,
  setTextColor,
  textAlign,
  textColor,
  textColors,
  toggleHighlight,
} from './formatting'

const fonts = [
  { id: 'inter', label: 'Inter', css: 'Inter, sans-serif' },
  { id: 'serif', label: 'Serif', css: "'Times New Roman', serif" },
]
const colors = [
  { id: 'brand', label: 'Red', value: '#C00414' },
  { id: 'muted', label: 'Gray', value: '#475467' },
]
const extensions = [...basic(), fontFamily({ fonts }), textColor({ colors }), textAlign()]

const doc = (...content: unknown[]) => ({ type: 'doc', schemaVersion: 1, content }) as DocJSON
const text = (value: string, marks?: unknown[]) => ({
  type: 'text',
  text: value,
  ...(marks && { marks }),
})

function editorWith(content: DocJSON) {
  return createEditor({ extensions, label: 'Text', content })
}

function selectAll(editor: ReturnType<typeof editorWith>, from = 1, to?: number): void {
  const { state } = editor.pm
  const end = to ?? state.doc.content.size - 1
  editor.run((s, dispatch) => {
    dispatch?.(s.tr.setSelection(TextSelection.create(s.doc, from, end)))
    return true
  })
}

describe('fontFamily and textColor', () => {
  it('set and remove a font and a colour on the selection', () => {
    const editor = editorWith(doc({ type: 'paragraph', content: [text('Hello world')] }))
    selectAll(editor, 1, 6)
    expect(editor.run(setFontFamily('serif'))).toBe(true)
    expect(editor.run(setTextColor('brand'))).toBe(true)
    expect(editor.getJSON().content[0]?.content?.[0]).toEqual(
      text('Hello', [
        { type: 'fontFamily', attrs: { font: 'serif' } },
        { type: 'textColor', attrs: { color: 'brand' } },
      ]),
    )
    // Another font replaces the first one.
    editor.run(setFontFamily('inter'))
    expect(editor.getJSON().content[0]?.content?.[0]?.marks?.[0]).toEqual({
      type: 'fontFamily',
      attrs: { font: 'inter' },
    })
    editor.run(setFontFamily(null))
    editor.run(setTextColor(null))
    expect(editor.getJSON().content[0]?.content).toEqual([text('Hello world')])
  })

  it('refuse ids that are not configured', () => {
    const editor = editorWith(doc({ type: 'paragraph', content: [text('Hello')] }))
    selectAll(editor)
    expect(editor.can(setFontFamily('comic-sans'))).toBe(false)
    expect(editor.can(setTextColor('#ff0000'))).toBe(false)
  })

  it('apply to what is typed next when nothing is selected', () => {
    const editor = editorWith(doc({ type: 'paragraph', content: [text('a')] }))
    editor.run(setTextColor('muted'))
    expect(editor.pm.state.storedMarks?.[0]?.attrs).toEqual({ color: 'muted' })
  })

  it('render to HTML with safe styles and data attributes', () => {
    const html = toHTML(
      doc({
        type: 'paragraph',
        content: [
          text('A', [
            { type: 'fontFamily', attrs: { font: 'serif' } },
            { type: 'textColor', attrs: { color: 'brand' } },
          ]),
        ],
      }),
      { extensions },
    )
    expect(html).toBe(
      '<p><span data-font="serif" style="font-family: &#39;Times New Roman&#39;, serif">' +
        '<span data-color="brand" style="color: #C00414">A</span></span></p>',
    )
  })

  it('parse pasted HTML: data attributes, matching font families and colours', () => {
    const parsed = fromHTML(
      '<p><span data-font="inter">a</span><span style="font-family: Times New Roman, serif">b</span>' +
        '<span style="font-family: Comic Sans MS">c</span><span style="color: rgb(192, 4, 20)">d</span>' +
        '<span style="color: #123456">e</span></p>',
      { extensions },
    )
    const runs = parsed.content[0]?.content ?? []
    expect(runs.map((run) => [run.text, run.marks?.map((m) => m.attrs)])).toEqual([
      ['a', [{ font: 'inter' }]],
      ['b', [{ font: 'serif' }]],
      ['c', undefined],
      ['d', [{ color: 'brand' }]],
      ['e', undefined],
    ])
  })

  it('validate() drops unknown fonts and colours from untrusted documents', () => {
    const result = validate(
      doc({
        type: 'paragraph',
        content: [
          text('x', [
            { type: 'fontFamily', attrs: { font: 'url(evil)' } },
            { type: 'textColor', attrs: { color: 'brand' } },
          ]),
        ],
      }),
      { extensions },
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.doc.content[0]?.content?.[0]?.marks).toEqual([
      { type: 'textColor', attrs: { color: 'brand' } },
    ])
    expect(result.removed.map((issue) => issue.code)).toContain('invalid-attr')
  })

  it('keeps the text in Markdown', () => {
    const markdown = toMarkdown(
      doc({
        type: 'paragraph',
        content: [text('plain '), text('red', [{ type: 'textColor', attrs: { color: 'brand' } }])],
      }),
      { extensions },
    )
    expect(markdown.trim()).toBe('plain red')
  })

  it('reject unsafe configuration and warn about low contrast', () => {
    expect(() => fontFamily({ fonts: [{ id: 'x', label: 'X', css: 'url(a)' }] })).toThrow(
      /plain CSS font-family/,
    )
    expect(() =>
      textColor({ colors: [{ id: 'x', label: 'X', value: 'red; background: url(a)' }] }),
    ).toThrow(/#hex or var/)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    textColor({ colors: [{ id: 'pale', label: 'Pale', value: '#FDA29B' }] })
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/"pale".*4\.5:1/))
    warn.mockRestore()
  })
})

describe('textAlign', () => {
  it('aligns the selected paragraphs and headings', () => {
    const editor = editorWith(
      doc(
        { type: 'heading', attrs: { level: 2 }, content: [text('Title')] },
        { type: 'paragraph', content: [text('Body')] },
      ),
    )
    expect(activeTextAlign(editor)).toBe('left')
    selectAll(editor)
    expect(editor.run(setTextAlign('center'))).toBe(true)
    expect(editor.getJSON().content.map((node) => node.attrs?.align)).toEqual(['center', 'center'])
    expect(activeTextAlign(editor)).toBe('center')
    editor.run(setTextAlign('left'))
    expect(editor.getJSON().content.map((node) => node.attrs?.align)).toEqual([null, null])
  })

  it('Mod-Shift-e centres instead of falling back to Mod-e (inline code)', () => {
    const element = document.createElement('div')
    document.body.append(element)
    const editor = createEditor({
      element,
      extensions,
      label: 'Text',
      content: doc({ type: 'paragraph', content: [text('x')] }),
    })
    const view = editor.pm.view
    if (!view) throw new Error('not mounted')
    view.someProp('handleKeyDown', (handle) =>
      handle(
        view,
        new KeyboardEvent('keydown', { key: 'E', shiftKey: true, ctrlKey: true, keyCode: 69 }),
      ),
    )
    expect(editor.getJSON().content[0]?.attrs?.align).toBe('center')
    expect(editor.pm.state.storedMarks ?? []).toEqual([])
    editor.destroy()
    element.remove()
  })

  it('renders text-align and keeps the node’s own attributes', () => {
    const html = toHTML(
      doc(
        { type: 'heading', attrs: { level: 3, align: 'right' }, content: [text('T')] },
        { type: 'paragraph', attrs: { align: null }, content: [text('P')] },
      ),
      { extensions },
    )
    expect(html).toBe('<h3 style="text-align: right">T</h3><p>P</p>')
  })

  it('parses alignment from pasted HTML', () => {
    const parsed = fromHTML('<p style="text-align: center">a</p><h2 align="right">b</h2><p>c</p>', {
      extensions,
    })
    expect(parsed.content.map((node) => node.attrs?.align)).toEqual(['center', 'right', null])
  })

  it('justifies: command, Mod-Shift-j, HTML both ways', () => {
    const element = document.createElement('div')
    document.body.append(element)
    const editor = createEditor({
      element,
      extensions,
      label: 'Text',
      content: doc({ type: 'paragraph', content: [text('x')] }),
    })
    const view = editor.pm.view
    if (!view) throw new Error('not mounted')
    view.someProp('handleKeyDown', (handle) =>
      handle(
        view,
        new KeyboardEvent('keydown', { key: 'J', shiftKey: true, ctrlKey: true, keyCode: 74 }),
      ),
    )
    expect(editor.getJSON().content[0]?.attrs?.align).toBe('justify')
    expect(activeTextAlign(editor)).toBe('justify')
    expect(toHTML(editor.getJSON(), { extensions })).toBe('<p style="text-align: justify">x</p>')
    editor.run(setTextAlign('left'))
    expect(editor.getJSON().content[0]?.attrs?.align).toBe(null)
    editor.destroy()
    element.remove()

    const parsed = fromHTML('<p style="text-align: justify">a</p><p align="justify">b</p>', {
      extensions,
    })
    expect(parsed.content.map((node) => node.attrs?.align)).toEqual(['justify', 'justify'])
    expect(validate(parsed, { extensions, mode: 'strict' }).ok).toBe(true)
  })

  it('validate() resets an unknown alignment', () => {
    const result = validate(
      doc({ type: 'paragraph', attrs: { align: 'justify;color:red' }, content: [text('x')] }),
      { extensions },
    )
    expect(result.ok && result.doc.content[0]?.attrs?.align).toBe(null)
  })

  it('cannot add an attribute a node already has', () => {
    const clash = defineExtension(() => ({
      name: 'clash',
      attributes: [
        {
          types: ['paragraph'],
          name: 'align',
          default: null,
          parse: () => null,
          render: () => null,
        },
      ],
    }))
    expect(() => createEditor({ extensions: [...extensions, clash()], label: 'x' })).toThrow(
      /Attribute "paragraph.align" is defined by both/,
    )
  })
})

describe('active font and colour', () => {
  it('report the shared value, or null for a mix', async () => {
    const { activeFontFamily, activeTextColor } = await import('./formatting')
    const editor = editorWith(
      doc({
        type: 'paragraph',
        content: [
          text('ab', [{ type: 'fontFamily', attrs: { font: 'serif' } }]),
          text('cd', [
            { type: 'fontFamily', attrs: { font: 'serif' } },
            { type: 'textColor', attrs: { color: 'brand' } },
          ]),
        ],
      }),
    )
    selectAll(editor, 1, 5)
    expect(activeFontFamily(editor)).toBe('serif')
    expect(activeTextColor(editor)).toBe(null)
    selectAll(editor, 3, 5)
    expect(activeTextColor(editor)).toBe('brand')
  })
})

describe('palettes for menus', () => {
  it('lists the configured fonts and colours, and whether text can be aligned', () => {
    const editor = editorWith(doc({ type: 'paragraph', content: [text('x')] }))
    expect(fontFamilies(editor)).toEqual(fonts)
    expect(textColors(editor)).toEqual(colors)
    expect(canAlignText(editor)).toBe(true)
    editor.destroy()

    const plain = createEditor({ extensions: basic(), label: 'Text' })
    expect(fontFamilies(plain)).toEqual([])
    expect(textColors(plain)).toEqual([])
    expect(canAlignText(plain)).toBe(false)
    plain.destroy()
  })
})

describe('highlight', () => {
  const marker = (color: string) => ({ type: 'highlight', attrs: { color } })
  const withHighlight = [...extensions, highlight()]
  const highlighted = (content: DocJSON) =>
    createEditor({ extensions: withHighlight, label: 'Text', content })

  it('sets, replaces and removes a highlight on the selection', () => {
    const editor = highlighted(doc({ type: 'paragraph', content: [text('Hello world')] }))
    selectAll(editor, 1, 6)
    expect(editor.run(setHighlight('yellow'))).toBe(true)
    expect(editor.getJSON().content[0]?.content?.[0]).toEqual(text('Hello', [marker('yellow')]))
    editor.run(setHighlight('green'))
    expect(editor.getJSON().content[0]?.content?.[0]).toEqual(text('Hello', [marker('green')]))
    expect(activeHighlight(editor)).toBe('green')
    editor.run(setHighlight(null))
    expect(editor.getJSON().content[0]?.content).toEqual([text('Hello world')])
    expect(activeHighlight(editor)).toBe(null)
  })

  it('works together with a text colour', () => {
    const editor = highlighted(doc({ type: 'paragraph', content: [text('Hello')] }))
    selectAll(editor)
    editor.run(setTextColor('brand'))
    editor.run(setHighlight('blue'))
    expect(editor.getJSON().content[0]?.content?.[0]?.marks).toEqual([
      marker('blue'),
      { type: 'textColor', attrs: { color: 'brand' } },
    ])
  })

  it('wraps a text colour and a link, wherever it is in the extensions', () => {
    const marks = [
      { type: 'link', attrs: { href: 'https://example.com' } },
      { type: 'textColor', attrs: { color: 'brand' } },
      marker('yellow'),
    ]
    const content = doc({ type: 'paragraph', content: [text('Hi', marks)] })
    const expected =
      '<p><mark data-highlight="yellow" style="background-color: #FEF08A">' +
      '<a href="https://example.com" rel="noopener noreferrer nofollow"><span data-color="brand" style="color: #C00414">Hi</span></a></mark></p>'
    // The inner <mark> would reset the text to the browser's black.
    for (const order of [withHighlight, [highlight(), ...extensions]]) {
      expect(toHTML(content, { extensions: order })).toBe(expected)
      const element = document.createElement('div')
      const editor = createEditor({ element, extensions: order, label: 'Text', content })
      expect(element.querySelector('p')?.firstElementChild?.tagName).toBe('MARK')
      expect(element.querySelector('mark span[data-color]')).not.toBeNull()
      editor.destroy()
    }
  })

  it('refuses ids that are not configured', () => {
    const editor = highlighted(doc({ type: 'paragraph', content: [text('Hello')] }))
    selectAll(editor)
    expect(editor.can(setHighlight('#ff0'))).toBe(false)
    expect(editor.can(toggleHighlight('nope'))).toBe(false)
  })

  it('toggleHighlight() and Mod-Shift-h toggle the first colour', () => {
    const editor = highlighted(doc({ type: 'paragraph', content: [text('Hello')] }))
    selectAll(editor)
    editor.run(toggleHighlight())
    expect(activeHighlight(editor)).toBe('yellow')
    editor.run(toggleHighlight())
    expect(activeHighlight(editor)).toBe(null)
    // Another colour on all of it: the shortcut puts the first colour instead.
    editor.run(setHighlight('pink'))
    editor.run(toggleHighlight())
    expect(activeHighlight(editor)).toBe('yellow')
    // A given colour.
    editor.run(toggleHighlight('green'))
    expect(activeHighlight(editor)).toBe('green')
    editor.run(toggleHighlight('green'))
    expect(activeHighlight(editor)).toBe(null)
  })

  it('Mod-Shift-h highlights in the first colour', () => {
    const element = document.createElement('div')
    document.body.append(element)
    const editor = createEditor({
      element,
      extensions: withHighlight,
      label: 'Text',
      content: doc({ type: 'paragraph', content: [text('Hello')] }),
    })
    selectAll(editor)
    const view = editor.pm.view
    if (!view) throw new Error('not mounted')
    const press = () =>
      view.someProp('handleKeyDown', (handle) =>
        handle(
          view,
          new KeyboardEvent('keydown', { key: 'H', shiftKey: true, ctrlKey: true, keyCode: 72 }),
        ),
      )
    press()
    expect(activeHighlight(editor)).toBe('yellow')
    press()
    expect(activeHighlight(editor)).toBe(null)
    editor.destroy()
    element.remove()
  })

  it('highlights what is typed next when nothing is selected', () => {
    const editor = highlighted(doc({ type: 'paragraph', content: [text('a')] }))
    editor.run(setHighlight('pink'))
    expect(editor.pm.state.storedMarks?.[0]?.attrs).toEqual({ color: 'pink' })
    expect(activeHighlight(editor)).toBe('pink')
  })

  it('renders <mark> with a data attribute and a safe background colour', () => {
    const html = toHTML(doc({ type: 'paragraph', content: [text('A', [marker('yellow')])] }), {
      extensions: withHighlight,
    })
    expect(html).toBe(
      '<p><mark data-highlight="yellow" style="background-color: #FEF08A">A</mark></p>',
    )
  })

  it('parses pasted HTML: data attribute, plain <mark>, matching backgrounds', () => {
    const parsed = fromHTML(
      '<p><mark data-highlight="green">a</mark><mark>b</mark>' +
        '<mark style="background-color: rgb(191, 219, 254)">c</mark>' +
        '<span style="background-color: #fbcfe8">d</span>' +
        '<span style="background-color: #123456">e</span>' +
        '<mark data-highlight="evil">f</mark></p>',
      { extensions: withHighlight },
    )
    const runs = parsed.content[0]?.content ?? []
    expect(runs.map((run) => [run.text, run.marks?.map((m) => m.attrs)])).toEqual([
      ['a', [{ color: 'green' }]],
      ['b', [{ color: 'yellow' }]],
      ['c', [{ color: 'blue' }]],
      ['d', [{ color: 'pink' }]],
      ['e', undefined],
      ['f', [{ color: 'yellow' }]],
    ])
  })

  it('validate() drops unknown highlights; Markdown keeps the text', () => {
    const result = validate(
      doc({
        type: 'paragraph',
        content: [text('x', [marker('url(evil)')]), text('y', [marker('blue')])],
      }),
      { extensions: withHighlight },
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.doc.content[0]?.content?.[1]?.marks).toEqual([marker('blue')])
    expect(result.doc.content[0]?.content?.[0]?.marks).toBeUndefined()
    expect(result.removed.map((issue) => issue.code)).toContain('invalid-attr')

    const markdown = toMarkdown(
      doc({ type: 'paragraph', content: [text('plain '), text('marked', [marker('yellow')])] }),
      { extensions: withHighlight },
    )
    expect(markdown.trim()).toBe('plain marked')
  })

  it('takes your own colours; rejects unsafe ones and warns about low contrast', () => {
    const own = [{ id: 'note', label: 'Note', value: 'var(--note)' }]
    const editor = createEditor({
      extensions: [...basic(), highlight({ colors: own })],
      label: 'Text',
    })
    expect(highlightColors(editor)).toEqual(own)
    editor.destroy()
    const plain = createEditor({ extensions: basic(), label: 'Text' })
    expect(highlightColors(plain)).toEqual([])
    plain.destroy()

    expect(() =>
      highlight({ colors: [{ id: 'x', label: 'X', value: 'red; background: url(a)' }] }),
    ).toThrow(/#hex or var/)
    expect(() => highlight({ colors: [] })).toThrow(/at least one/)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    highlight()
    expect(warn).not.toHaveBeenCalled()
    highlight({ colors: [{ id: 'dark', label: 'Dark', value: '#1D4ED8' }] })
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/"dark".*4\.5:1/))
    warn.mockRestore()
  })
})
