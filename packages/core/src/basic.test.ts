// @vitest-environment jsdom
import { DOMParser as PMDOMParser } from 'prosemirror-model'
import { AllSelection, TextSelection } from 'prosemirror-state'
import { afterEach, describe, expect, it } from 'vitest'
import {
  clearFormatting,
  redo,
  setHeading,
  setLink,
  setParagraph,
  sinkListItem,
  toggleBlockquote,
  toggleBold,
  toggleBulletList,
  toggleCode,
  toggleHeading,
  toggleItalic,
  toggleOrderedList,
  toggleStrike,
  toggleUnderline,
  undo,
  unsetLink,
} from './commands'
import { createEditor } from './editor'
import { type BasicOptions, basic } from './presets'
import type { Command, DocJSON, Editor, NodeJSON } from './types'
import { isAllowedUrl } from './url'

const editors: Editor[] = []
afterEach(() => {
  for (const e of editors.splice(0)) e.destroy()
  document.body.innerHTML = ''
})

const p = (text?: string, marks?: string[]): NodeJSON => ({
  type: 'paragraph',
  ...(text !== undefined && {
    content: [{ type: 'text', text, ...(marks && { marks: marks.map((type) => ({ type })) }) }],
  }),
})
const docOf = (...content: NodeJSON[]): DocJSON => ({ type: 'doc', schemaVersion: 1, content })

function setup(content?: DocJSON, options?: BasicOptions): { editor: Editor; el: HTMLElement } {
  const el = document.createElement('div')
  document.body.append(el)
  const editor = createEditor({
    element: el,
    extensions: basic(options),
    label: 'Test',
    ...(content && { content }),
  })
  editors.push(editor)
  return { editor, el }
}

const selectAll: Command = (state, dispatch) => {
  dispatch?.(state.tr.setSelection(new AllSelection(state.doc)))
  return true
}
const cursorAt =
  (pos: number): Command =>
  (state, dispatch) => {
    dispatch?.(state.tr.setSelection(TextSelection.create(state.doc, pos)))
    return true
  }
const selectRange =
  (from: number, to: number): Command =>
  (state, dispatch) => {
    dispatch?.(state.tr.setSelection(TextSelection.create(state.doc, from, to)))
    return true
  }

/** Type text one character at a time, through ProseMirror's input handling (fires input rules). */
function type(editor: Editor, text: string): void {
  const view = editor.pm.view
  if (!view) throw new Error('not mounted')
  for (const ch of text) {
    const { from, to } = view.state.selection
    const handled = view.someProp('handleTextInput', (f) =>
      f(view, from, to, ch, () => view.state.tr.insertText(ch, from, to)),
    )
    if (!handled) view.dispatch(view.state.tr.insertText(ch, from, to))
  }
}

function key(
  el: HTMLElement,
  k: string,
  mods: { ctrl?: boolean; shift?: boolean; alt?: boolean } = {},
): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    key: k,
    ctrlKey: !!mods.ctrl,
    shiftKey: !!mods.shift,
    altKey: !!mods.alt,
    bubbles: true,
    cancelable: true,
  })
  el.dispatchEvent(event)
  return event
}

describe('basic()', () => {
  it('can leave extensions out', () => {
    const { editor } = setup(docOf(p('x')), { strike: false, list: false })
    const { schema } = editor.pm
    expect(schema.marks.strike).toBeUndefined()
    expect(schema.nodes.bulletList).toBeUndefined()
    expect(schema.marks.bold).toBeDefined()
    // Commands for missing extensions return false instead of throwing.
    expect(editor.can(toggleStrike())).toBe(false)
    expect(editor.can(toggleBulletList())).toBe(false)
  })
})

describe('marks', () => {
  it.each([
    ['bold', toggleBold],
    ['italic', toggleItalic],
    ['underline', toggleUnderline],
    ['strike', toggleStrike],
    ['code', toggleCode],
  ] as const)('%s toggles on and off', (name, command) => {
    const { editor } = setup(docOf(p('text')))
    editor.run(selectAll)
    editor.run(command())
    expect(editor.isActive(name)).toBe(true)
    editor.run(command())
    expect(editor.isActive(name)).toBe(false)
  })

  it('keyboard shortcuts toggle marks', () => {
    const { editor, el } = setup(docOf(p('text')))
    editor.run(selectAll)
    key(el, 'b', { ctrl: true })
    key(el, 'i', { ctrl: true })
    key(el, 'u', { ctrl: true })
    expect([...editor.getSnapshot().marks].sort()).toEqual(['bold', 'italic', 'underline'])
  })

  it('code excludes other marks', () => {
    const { editor } = setup(docOf(p('text', ['bold'])))
    editor.run(selectAll)
    editor.run(toggleCode())
    expect(editor.isActive('code')).toBe(true)
    expect(editor.isActive('bold')).toBe(false)
  })

  it('clearFormatting removes every mark', () => {
    const { editor, el } = setup(docOf(p('text', ['bold', 'italic'])))
    editor.run(selectAll)
    expect(editor.run(clearFormatting())).toBe(true)
    expect(editor.getSnapshot().marks.size).toBe(0)
    expect(editor.can(clearFormatting())).toBe(false)
    // Mod-\ is bound in the core.
    editor.setContent(docOf(p('text', ['bold'])))
    editor.run(selectAll)
    key(el, '\\', { ctrl: true })
    expect(editor.isActive('bold')).toBe(false)
  })

  it.each([
    ['**bold** ', 'bold', 'bold'],
    ['__bold__ ', 'bold', 'bold'],
    ['*it* ', 'italic', 'it'],
    ['_it_ ', 'italic', 'it'],
    ['~~gone~~ ', 'strike', 'gone'],
    ['`x()` ', 'code', 'x()'],
  ])('markdown shortcut %j applies %s', (input, mark, text) => {
    const { editor } = setup()
    type(editor, input)
    const json = editor.getJSON().content[0]?.content ?? []
    expect(json[0]).toEqual({ type: 'text', text, marks: [{ type: mark }] })
    expect(json[1]).toEqual({ type: 'text', text: ' ' })
  })

  it('does not treat a word with underscores as italic', () => {
    const { editor } = setup()
    type(editor, 'snake_case_name ')
    expect(editor.getJSON().content[0]).toEqual(p('snake_case_name '))
  })
})

describe('headings', () => {
  it('set, toggle and back to paragraph', () => {
    const { editor } = setup(docOf(p('Title')))
    editor.run(setHeading(2))
    expect(editor.isActive('heading', { level: 2 })).toBe(true)
    editor.run(toggleHeading(2))
    expect(editor.isActive('heading')).toBe(false)
    editor.run(setHeading(1))
    editor.run(setParagraph())
    expect(editor.getSnapshot().block.type).toBe('paragraph')
  })

  it('levels are 1 to 6 in the types too', () => {
    const { editor } = setup(docOf(p('x')))
    // @ts-expect-error There is no <h7>.
    expect(editor.can(setHeading(7))).toBe(false)
    // @ts-expect-error A level is a number, not a string.
    expect(() => basic({ heading: { levels: ['1'] } })).not.toThrow()
  })

  it('only allows configured levels', () => {
    const { editor } = setup(docOf(p('x')), { heading: { levels: [2, 3] } })
    expect(editor.can(setHeading(1))).toBe(false)
    expect(editor.can(setHeading(2))).toBe(true)
    expect(editor.can(setHeading(4))).toBe(false)
  })

  it('"## " turns the line into a level 2 heading', () => {
    const { editor } = setup()
    type(editor, '## Hi')
    expect(editor.getJSON().content[0]).toEqual({
      type: 'heading',
      attrs: { level: 2 },
      content: [{ type: 'text', text: 'Hi' }],
    })
  })

  it('Backspace right after a shortcut undoes it', () => {
    const { editor, el } = setup()
    type(editor, '## ')
    expect(editor.isActive('heading')).toBe(true)
    key(el, 'Backspace')
    expect(editor.getJSON().content[0]).toEqual(p('## '))
  })

  it('Mod-Alt-2 toggles a heading', () => {
    const { editor, el } = setup(docOf(p('x')))
    key(el, '2', { ctrl: true, alt: true })
    expect(editor.isActive('heading', { level: 2 })).toBe(true)
  })
})

describe('lists', () => {
  it('bullet list on, switch to ordered, off', () => {
    const { editor } = setup(docOf(p('item')))
    editor.run(toggleBulletList())
    expect(editor.isActive('bulletList')).toBe(true)
    editor.run(toggleOrderedList())
    expect(editor.isActive('orderedList')).toBe(true)
    expect(editor.isActive('bulletList')).toBe(false)
    editor.run(toggleOrderedList())
    expect(editor.isActive('orderedList')).toBe(false)
    expect(editor.getJSON().content[0]).toEqual(p('item'))
  })

  it('"- " and "3. " start lists', () => {
    const a = setup().editor
    type(a, '- one')
    expect(a.isActive('bulletList')).toBe(true)
    const b = setup().editor
    type(b, '3. three')
    expect(b.getJSON().content[0]).toMatchObject({ type: 'orderedList', attrs: { order: 3 } })
  })

  it('Tab nests inside a list but is left to the browser outside one', () => {
    const { editor, el } = setup()
    const outside = key(el, 'Tab')
    expect(outside.defaultPrevented).toBe(false)

    type(editor, '- one')
    key(el, 'Enter')
    type(editor, 'two')
    expect(editor.can(sinkListItem())).toBe(true)
    const inside = key(el, 'Tab')
    expect(inside.defaultPrevented).toBe(true)
    const list = editor.getJSON().content[0]
    expect(list?.content).toHaveLength(1) // "two" is now nested under "one"
  })
})

describe('blockquote', () => {
  it('toggles and has a "> " shortcut', () => {
    const { editor } = setup(docOf(p('quote')))
    editor.run(toggleBlockquote())
    expect(editor.isActive('blockquote')).toBe(true)
    editor.run(toggleBlockquote())
    expect(editor.isActive('blockquote')).toBe(false)

    const b = setup().editor
    type(b, '> q')
    expect(b.isActive('blockquote')).toBe(true)
  })
})

describe('links', () => {
  it('links the selection and refuses unsafe URLs', () => {
    const { editor, el } = setup(docOf(p('site')))
    editor.run(selectAll)
    expect(editor.run(setLink({ href: 'javascript:alert(1)' }))).toBe(false)
    expect(editor.run(setLink({ href: 'java\tscript:alert(1)' }))).toBe(false)
    expect(editor.run(setLink({ href: 'https://example.com' }))).toBe(true)
    expect(editor.isActive('link', { href: 'https://example.com' })).toBe(true)
    const a = el.querySelector('a')
    expect(a?.getAttribute('href')).toBe('https://example.com')
    expect(a?.getAttribute('rel')).toBe('noopener noreferrer nofollow')
    expect(a?.hasAttribute('target')).toBe(false)
  })

  it('updates or removes the whole link around the cursor', () => {
    const { editor } = setup(docOf(p('a link here')))
    editor.run(selectRange(3, 7)) // "link"
    editor.run(setLink({ href: '/old' }))
    editor.run(cursorAt(5))
    editor.run(setLink({ href: '/new' }))
    expect(editor.getJSON().content[0]?.content?.[1]).toEqual({
      type: 'text',
      text: 'link',
      marks: [{ type: 'link', attrs: { href: '/new', title: null } }],
    })
    editor.run(cursorAt(5))
    expect(editor.run(unsetLink())).toBe(true)
    expect(editor.getJSON().content[0]).toEqual(p('a link here'))
  })

  it('inserts the URL as text when nothing is selected', () => {
    const { editor } = setup(docOf(p('go ')))
    editor.run(cursorAt(4))
    editor.run(setLink({ href: 'https://x.uz' }))
    expect(editor.getJSON().content[0]?.content?.[1]).toMatchObject({
      text: 'https://x.uz',
      marks: [{ type: 'link' }],
    })
  })

  it('respects configured protocols', () => {
    const { editor } = setup(docOf(p('x')), { link: { protocols: ['https'] } })
    editor.run(selectAll)
    expect(editor.can(setLink({ href: 'http://insecure.uz' }))).toBe(false)
    expect(editor.can(setLink({ href: 'https://secure.uz' }))).toBe(true)
  })
})

describe('pasting HTML', () => {
  const parse = (editor: Editor, html: string): unknown => {
    const container = document.createElement('div')
    container.innerHTML = html
    return PMDOMParser.fromSchema(editor.pm.schema).parse(container).toJSON()
  }

  it('drops links with unsafe protocols but keeps the text', () => {
    const { editor } = setup()
    expect(parse(editor, '<p><a href="javascript:alert(1)">click</a></p>')).toEqual({
      type: 'doc',
      content: [p('click')],
    })
  })

  it('maps formatting tags and ignores Google Docs wrapper <b>', () => {
    const { editor } = setup()
    expect(parse(editor, '<p><b>bold</b> <i>it</i> <del>x</del></p>')).toEqual({
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'bold', marks: [{ type: 'bold' }] },
            { type: 'text', text: ' ' },
            { type: 'text', text: 'it', marks: [{ type: 'italic' }] },
            { type: 'text', text: ' ' },
            { type: 'text', text: 'x', marks: [{ type: 'strike' }] },
          ],
        },
      ],
    })
    expect(parse(editor, '<b style="font-weight:normal"><p>plain</p></b>')).toEqual({
      type: 'doc',
      content: [p('plain')],
    })
  })
})

describe('history', () => {
  it('undo and redo', () => {
    const { editor } = setup(docOf(p('a')))
    editor.run(selectAll)
    editor.run(toggleBold())
    editor.run(undo())
    expect(editor.isActive('bold')).toBe(false)
    editor.run(redo())
    editor.run(selectAll)
    expect(editor.isActive('bold')).toBe(true)
  })
})

describe('line breaks', () => {
  it('Shift-Enter inserts a hard break', () => {
    const { editor, el } = setup(docOf(p('ab')))
    editor.run(cursorAt(2))
    key(el, 'Enter', { shift: true })
    expect(editor.getJSON().content[0]?.content?.[1]).toEqual({ type: 'hardBreak' })
  })
})

describe('getText', () => {
  it('separates blocks, keeps line breaks and nested text', () => {
    const { editor } = setup(
      docOf(
        { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Title' }] },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'one ' },
            { type: 'text', text: 'bold', marks: [{ type: 'bold' }] },
            { type: 'hardBreak' },
            { type: 'text', text: 'two' },
          ],
        },
        { type: 'bulletList', content: [{ type: 'listItem', content: [p('item')] }] },
      ),
    )
    expect(editor.getText()).toBe('Title\n\none bold\ntwo\n\nitem')
    expect(editor.getText({ blockSeparator: ' ' })).toBe('Title one bold\ntwo item')
  })

  it('is empty for an empty document and follows edits', () => {
    const { editor } = setup()
    expect(editor.getText()).toBe('')
    editor.run((state, dispatch) => {
      dispatch?.(state.tr.insertText('Salom dunyo', 1))
      return true
    })
    expect(editor.getText()).toBe('Salom dunyo')
    expect(editor.getText().split(/\s+/).filter(Boolean)).toHaveLength(2)
  })

  it('throws after destroy', () => {
    const { editor } = setup()
    editor.destroy()
    expect(() => editor.getText()).toThrow(/destroy/)
  })
})

describe('isAllowedUrl', () => {
  it.each([
    ['https://example.com', true],
    ['mailto:a@b.uz', true],
    ['tel:+998901234567', true],
    ['/relative/path', true],
    ['#anchor', true],
    ['page.html', true],
    ['javascript:alert(1)', false],
    ['JAVASCRIPT:alert(1)', false],
    [' javascript:alert(1)', false],
    ['java\nscript:alert(1)', false],
    ['data:text/html,<script>alert(1)</script>', false],
    ['vbscript:x', false],
    ['', false],
  ])('%j → %s', (href, ok) => {
    expect(isAllowedUrl(href)).toBe(ok)
  })
})
