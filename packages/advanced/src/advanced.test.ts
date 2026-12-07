// @vitest-environment jsdom
import { createEditor, type DocJSON, type Editor, type NodeJSON } from '@writeon/core'
import { toggleBold, toggleBulletList, undo } from '@writeon/core/commands'
import { defineExtension } from '@writeon/core/extension'
import { basic } from '@writeon/core/presets'
import { TextSelection } from 'prosemirror-state'
import { afterEach, describe, expect, it } from 'vitest'
import advancedDefault, {
  advanced,
  advancedSchema,
  setCodeBlockLanguage,
  toggleCodeBlock,
  toggleTaskChecked,
  toggleTaskList,
} from './index'

const editors: Editor[] = []
afterEach(() => {
  for (const e of editors.splice(0)) e.destroy()
  document.body.innerHTML = ''
})

const t = (text: string): NodeJSON => ({ type: 'text', text })
const p = (text?: string): NodeJSON =>
  text ? { type: 'paragraph', content: [t(text)] } : { type: 'paragraph' }
const task = (checked: boolean, text: string): NodeJSON => ({
  type: 'taskItem',
  attrs: { checked },
  content: [p(text)],
})
const docOf = (...content: NodeJSON[]): DocJSON => ({ type: 'doc', schemaVersion: 1, content })

describe('getText with advanced nodes', () => {
  it('writes mentions as @label, and table cells and tasks as blocks', () => {
    const editor = setup(
      docOf(
        {
          type: 'paragraph',
          content: [t('Hi '), { type: 'mention', attrs: { id: 'u1', label: 'Aziza' } }, t('!')],
        },
        { type: 'image', attrs: { src: 'https://example.com/a.png', alt: 'A cat' } },
        { type: 'taskList', content: [task(false, 'todo')] },
        {
          type: 'table',
          content: [
            {
              type: 'tableRow',
              content: [
                { type: 'tableCell', content: [p('a')] },
                { type: 'tableCell', content: [p('b')] },
              ],
            },
          ],
        },
      ),
    )
    expect(editor.getText()).toBe('Hi @Aziza!\n\ntodo\n\na\n\nb')
  })
})

function setup(content: DocJSON, eager = false): Editor {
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

function key(editor: Editor, k: string, mods: { ctrl?: boolean; alt?: boolean } = {}): void {
  editor.pm.view?.dom.dispatchEvent(
    new KeyboardEvent('keydown', {
      key: k,
      ctrlKey: !!mods.ctrl,
      altKey: !!mods.alt,
      bubbles: true,
      cancelable: true,
    }),
  )
}

function cursorAt(editor: Editor, pos: number): void {
  const view = editor.pm.view
  if (!view) throw new Error('not mounted')
  view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, pos)))
}

const endOf = (editor: Editor): number => editor.pm.state.doc.content.size - 1

describe('editor.extend()', () => {
  it('adds behaviour while keeping the document, undo history and selection', async () => {
    const editor = setup(docOf(p('hello')))
    cursorAt(editor, 6)
    editor.run(toggleBold())
    type(editor, '!')
    const before = editor.getJSON()

    await editor.extend(() => Promise.resolve({ default: advancedDefault }))

    expect(editor.getJSON()).toEqual(before)
    expect(editor.pm.state.selection.from).toBe(7)
    expect(editor.getSnapshot().canUndo).toBe(true)
    editor.run(undo())
    expect(editor.getJSON().content).toEqual([p('hello')])
    // The new behaviour works.
    type(editor, ' ')
    cursorAt(editor, 6)
    expect(editor.run(toggleCodeBlock())).toBe(true)
  })

  it('accepts a plain list and skips extensions already added', async () => {
    const editor = setup(docOf(p('x')), true)
    const plugins = editor.pm.state.plugins.length
    await editor.extend(advanced())
    expect(editor.pm.state.plugins.length).toBe(plugins)
  })

  it('refuses extensions that bring nodes or miss requirements', async () => {
    const editor = setup(docOf(p('x')))
    const withNodes = defineExtension(() => ({ name: 'n', nodes: { foo: { group: 'block' } } }))()
    await expect(editor.extend([withNodes])).rejects.toThrow(/cannot be added to a running editor/)
    const needy = defineExtension(() => ({ name: 'needy', requires: ['missing'] }))()
    await expect(editor.extend([needy])).rejects.toThrow(/requires "missing"/)
  })

  it('does nothing after destroy while loading', async () => {
    const editor = setup(docOf(p('x')))
    const pending = editor.extend(() => Promise.resolve(advanced()))
    editor.destroy()
    await expect(pending).resolves.toBeUndefined()
  })
})

describe('advancedSchema() alone (basic mode)', () => {
  it('shows task lists with a disabled checkbox and code blocks', () => {
    const editor = setup(
      docOf(
        { type: 'taskList', content: [task(true, 'done'), task(false, 'todo')] },
        { type: 'codeBlock', attrs: { language: 'ts' }, content: [t('let a = 1')] },
      ),
    )
    const dom = editor.pm.view?.dom as HTMLElement
    const [done, todo] = dom.querySelectorAll<HTMLInputElement>('input[type=checkbox]')
    expect(done?.disabled).toBe(true)
    expect(done?.checked).toBe(true)
    // An unchecked item has no `checked` attribute (not checked="false").
    expect(todo?.disabled).toBe(true)
    expect(todo?.checked).toBe(false)
    expect(todo?.hasAttribute('checked')).toBe(false)
    expect(dom.querySelector('pre code.language-ts')?.textContent).toBe('let a = 1')
  })
})

describe('task list', () => {
  it('turns "[ ] " and "[x] " into task items', () => {
    const editor = setup(docOf(p()), true)
    type(editor, '[x] done')
    expect(editor.getJSON().content).toEqual([{ type: 'taskList', content: [task(true, 'done')] }])
  })

  it('makes the checkbox clickable and labelled by its text', () => {
    const editor = setup(docOf({ type: 'taskList', content: [task(false, 'buy milk')] }), true)
    const dom = editor.pm.view?.dom as HTMLElement
    const checkbox = dom.querySelector('input[type=checkbox]') as HTMLInputElement
    expect(checkbox.disabled).toBe(false)
    const label = document.getElementById(checkbox.getAttribute('aria-labelledby') ?? '')
    expect(label?.textContent).toBe('buy milk')
    checkbox.click()
    expect(editor.getJSON().content).toEqual([
      { type: 'taskList', content: [task(true, 'buy milk')] },
    ])
  })

  it('adds an unchecked item on Enter and toggles with Mod-Enter', () => {
    const editor = setup(docOf({ type: 'taskList', content: [task(true, 'a')] }), true)
    cursorAt(editor, 4)
    key(editor, 'Enter')
    type(editor, 'b')
    key(editor, 'Enter', { ctrl: true })
    expect(editor.getJSON().content).toEqual([
      { type: 'taskList', content: [task(true, 'a'), task(true, 'b')] },
    ])
    expect(editor.run(toggleTaskChecked())).toBe(true)
  })

  it('converts a bullet list into a task list and back out', () => {
    const editor = setup(docOf(p('a')), true)
    cursorAt(editor, 2)
    editor.run(toggleBulletList())
    editor.run(toggleTaskList())
    expect(editor.getJSON().content).toEqual([{ type: 'taskList', content: [task(false, 'a')] }])
    expect(editor.pm.state.selection.from).toBe(4)
    editor.run(toggleTaskList())
    expect(editor.getJSON().content).toEqual([p('a')])
  })
})

describe('code block', () => {
  it('starts with ``` and a language', () => {
    const editor = setup(docOf(p()), true)
    type(editor, '```ts let')
    expect(editor.getJSON().content).toEqual([
      { type: 'codeBlock', attrs: { language: 'ts' }, content: [t('let')] },
    ])
  })

  it('keeps Enter inside, and leaves on the second empty line at the end', () => {
    const editor = setup(
      docOf({ type: 'codeBlock', attrs: { language: null }, content: [t('a')] }),
      true,
    )
    cursorAt(editor, endOf(editor))
    key(editor, 'Enter')
    key(editor, 'Enter')
    expect(editor.pm.state.doc.firstChild?.textContent).toBe('a\n\n')
    key(editor, 'Enter')
    type(editor, 'after')
    expect(editor.getJSON().content).toEqual([
      { type: 'codeBlock', attrs: { language: null }, content: [t('a')] },
      p('after'),
    ])
  })

  it('turns an empty block back into a paragraph on Backspace', () => {
    const editor = setup(docOf({ type: 'codeBlock', attrs: { language: null } }), true)
    cursorAt(editor, 1)
    key(editor, 'Backspace')
    expect(editor.getJSON().content).toEqual([p()])
  })

  it('does not capture Tab', () => {
    const editor = setup(
      docOf({ type: 'codeBlock', attrs: { language: null }, content: [t('a')] }),
      true,
    )
    cursorAt(editor, 2)
    key(editor, 'Tab')
    expect(editor.pm.state.doc.textContent).toBe('a')
  })

  it('sets the language, refusing unsafe values', () => {
    const editor = setup(
      docOf({ type: 'codeBlock', attrs: { language: null }, content: [t('a')] }),
      true,
    )
    cursorAt(editor, 1)
    expect(editor.run(setCodeBlockLanguage('python'))).toBe(true)
    expect(editor.run(setCodeBlockLanguage('x" onclick="y'))).toBe(false)
    expect(editor.pm.state.doc.firstChild?.attrs.language).toBe('python')
  })
})
