// @vitest-environment jsdom
import { insertMention } from '@mfsv-rte/advanced'
import { advancedSchema } from '@mfsv-rte/advanced/schema'
import { createEditor, type DocJSON, type Editor, type NodeJSON } from '@mfsv-rte/core'
import { setHeading, toggleBulletList, undo } from '@mfsv-rte/core/commands'
import { basic } from '@mfsv-rte/core/presets'
import { TextSelection } from 'prosemirror-state'
import { afterEach, describe, expect, it } from 'vitest'
import {
  createSuggestionMenu,
  filterSuggestions,
  type SuggestionItem,
  type SuggestionMenuOptions,
} from './suggestion'

const editors: Editor[] = []
const offs: (() => void)[] = []
afterEach(() => {
  for (const off of offs.splice(0)) off()
  for (const e of editors.splice(0)) e.destroy()
  document.body.innerHTML = ''
})

const p = (text?: string): NodeJSON =>
  text ? { type: 'paragraph', content: [{ type: 'text', text }] } : { type: 'paragraph' }
const docOf = (...content: NodeJSON[]): DocJSON => ({ type: 'doc', schemaVersion: 1, content })
const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0))

const commands: SuggestionItem[] = [
  { id: 'h1', label: 'Heading 1', keywords: ['title'], command: () => setHeading(1) },
  { id: 'h2', label: 'Heading 2', command: () => setHeading(2) },
  { id: 'list', label: 'Bulleted list', keywords: ['ul'], command: toggleBulletList },
]

function setup(options: Partial<SuggestionMenuOptions> = {}, content = docOf(p())) {
  const element = document.createElement('div')
  document.body.append(element)
  const editor = createEditor({
    extensions: [...basic(), advancedSchema()],
    content,
    label: 'Text',
    element,
  })
  editors.push(editor)
  const menu = createSuggestionMenu(editor, {
    char: '/',
    label: 'Commands',
    items: (query) => filterSuggestions(commands, query),
    idPrefix: 's',
    ...options,
  })
  offs.push(menu.subscribe(() => {}))
  editor.focus()
  return { editor, menu }
}

async function type(editor: Editor, text: string): Promise<void> {
  const view = editor.pm.view
  if (!view) throw new Error('not mounted')
  for (const ch of text) view.dispatch(view.state.tr.insertText(ch))
  await tick()
}

function key(editor: Editor, k: string): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })
  editor.pm.view?.dom.dispatchEvent(event)
  return event
}

describe('filterSuggestions', () => {
  it('ranks prefix matches before substring matches, using keywords', () => {
    expect(filterSuggestions(commands, 'head').map((i) => i.id)).toEqual(['h1', 'h2'])
    expect(filterSuggestions(commands, 'ul').map((i) => i.id)).toEqual(['list'])
    expect(filterSuggestions(commands, 'ing').map((i) => i.id)).toEqual(['h1', 'h2'])
    expect(filterSuggestions(commands, '').length).toBe(3)
  })
})

describe('createSuggestionMenu', () => {
  it('opens after the trigger, filters, and wires the editor as a combobox', async () => {
    const { editor, menu } = setup()
    await type(editor, '/he')
    const state = menu.getState()
    expect(state.open).toBe(true)
    expect(state.query).toBe('he')
    expect(state.items.map((i) => i.id)).toEqual(['h1', 'h2'])
    expect(state.status).toBe('2 suggestions')
    const dom = editor.pm.view?.dom as HTMLElement
    expect(dom.getAttribute('aria-controls')).toBe('s-listbox')
    expect(dom.getAttribute('aria-autocomplete')).toBe('list')
    expect(dom.getAttribute('aria-activedescendant')).toBe('s-option-h1')
    expect(menu.getListboxProps().attrs).toMatchObject({
      role: 'listbox',
      'aria-label': 'Commands',
    })
    expect(menu.getOptionProps('h1').attrs).toMatchObject({
      role: 'option',
      'aria-selected': 'true',
    })
    expect(dom.getAttribute('role')).toBe('textbox')
  })

  it('needs whitespace or a line start before the trigger and closes on space', async () => {
    const { editor, menu } = setup()
    await type(editor, 'a/he')
    expect(menu.getState().open).toBe(false)
    await type(editor, ' /he')
    expect(menu.getState().open).toBe(true)
    await type(editor, ' ')
    expect(menu.getState().open).toBe(false)
    expect((editor.pm.view?.dom as HTMLElement).hasAttribute('aria-controls')).toBe(false)
  })

  it('stays closed when nothing matches and inside code', async () => {
    const { editor, menu } = setup()
    await type(editor, '/zzz')
    expect(menu.getState().open).toBe(false)
    const code = { type: 'codeBlock', attrs: { language: null } }
    const other = setup({}, docOf(code as NodeJSON))
    await type(other.editor, '/he')
    expect(other.menu.getState().open).toBe(false)
  })

  it('moves the highlight with arrows and chooses with Enter, as one undo step', async () => {
    const { editor, menu } = setup({}, docOf(p('x')))
    const view = editor.pm.view
    view?.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, 2)))
    await type(editor, ' /head')
    expect(key(editor, 'ArrowDown').defaultPrevented).toBe(true)
    expect(menu.getState().activeId).toBe('h2')
    expect((editor.pm.view?.dom as HTMLElement).getAttribute('aria-activedescendant')).toBe(
      's-option-h2',
    )
    key(editor, 'ArrowDown') // wraps
    expect(menu.getState().activeId).toBe('h1')
    key(editor, 'ArrowUp')
    const enter = key(editor, 'Enter')
    expect(enter.defaultPrevented).toBe(true)
    expect(editor.getJSON().content).toEqual([
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'x ' }] },
    ])
    expect(menu.getState().open).toBe(false)
    // One undo reverts the heading and the removed trigger together (the
    // history may also group the quick typing before it).
    editor.run(undo())
    const after = editor.getJSON().content[0]
    expect(after?.type).toBe('paragraph')
    expect(editor.pm.state.doc.textContent).not.toBe('x ')
  })

  it('closes with Escape until the user types elsewhere', async () => {
    const { editor, menu } = setup()
    await type(editor, '/h')
    key(editor, 'Escape')
    expect(menu.getState().open).toBe(false)
    await type(editor, 'e')
    expect(menu.getState().open).toBe(false)
    await type(editor, ' /h')
    expect(menu.getState().open).toBe(true)
  })

  it('selects with the mouse without taking focus', async () => {
    const { editor, menu } = setup()
    await type(editor, '/list')
    const props = menu.getOptionProps('list')
    let prevented = false
    props.on.mousedown?.({
      preventDefault: () => (prevented = true),
      currentTarget: null,
      target: null,
    })
    expect(prevented).toBe(true)
    props.on.click?.({ preventDefault() {}, currentTarget: null, target: null })
    expect(editor.getJSON().content[0]?.type).toBe('bulletList')
  })

  it('loads async items and ignores stale answers', async () => {
    const pending: ((items: SuggestionItem[]) => void)[] = []
    const { editor, menu } = setup({
      items: () =>
        new Promise((resolve) => {
          pending.push(resolve)
        }),
    })
    await type(editor, '/a')
    expect(menu.getState().loading).toBe(true)
    await type(editor, 'b')
    pending[1]?.([commands[1] as SuggestionItem])
    await tick()
    pending[0]?.([commands[0] as SuggestionItem])
    await tick()
    expect(menu.getState().items.map((i) => i.id)).toEqual(['h2'])
    expect(menu.getState().loading).toBe(false)
  })

  it('inserts mentions with @', async () => {
    const people: SuggestionItem[] = [
      {
        id: 'u1',
        label: 'Ali Valiyev',
        command: () => insertMention({ id: 'u1', label: 'Ali Valiyev' }),
      },
    ]
    const { editor, menu } = setup({
      char: '@',
      label: 'People',
      items: (q) => filterSuggestions(people, q),
    })
    await type(editor, 'Hi @al')
    expect(menu.getState().open).toBe(true)
    key(editor, 'Enter')
    expect(editor.getJSON().content).toEqual([
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Hi ' },
          { type: 'mention', attrs: { id: 'u1', label: 'Ali Valiyev' } },
          { type: 'text', text: ' ' },
        ],
      },
    ])
    expect(editor.pm.view?.dom.querySelector('[data-type=mention]')?.textContent).toBe(
      '@Ali Valiyev',
    )
  })
})
