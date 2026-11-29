// @vitest-environment jsdom
import { createEditor, type DocJSON, type Editor } from '@mfsv-rte/core'
import { basic } from '@mfsv-rte/core/presets'
import { afterEach, describe, expect, it } from 'vitest'
import { applyProps, basicBlockTypeItems, createMenu } from './index'
import uz from './locales/uz'

const doc = (text: string): DocJSON => ({
  type: 'doc',
  schemaVersion: 1,
  content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
})
const frame = (): Promise<void> => new Promise((r) => setTimeout(r, 40))
const editors: Editor[] = []
// Controllers listen on document while subscribed; unsubscribe after each test.
const subscriptions: (() => void)[] = []
afterEach(() => {
  for (const off of subscriptions.splice(0)) off()
  for (const e of editors.splice(0)) e.destroy()
  document.body.innerHTML = ''
})

function setup() {
  const el = document.createElement('div')
  document.body.append(el)
  const editor = createEditor({
    element: el,
    extensions: basic(),
    label: 'Text',
    content: doc('hello'),
  })
  editors.push(editor)
  const menu = createMenu(editor, {
    items: basicBlockTypeItems(),
    label: 'Text style',
    idPrefix: 'm',
  })
  const trigger = document.createElement('button')
  const list = document.createElement('div')
  const entries = new Map<string, HTMLElement>()
  for (const item of menu.items) {
    const entry = document.createElement('div')
    entry.textContent = item.label
    entries.set(item.id, entry)
    list.append(entry)
  }
  document.body.append(trigger, list)
  const render = () => {
    applyProps(trigger, menu.getTriggerProps())
    applyProps(list, menu.getMenuProps())
    list.hidden = !menu.getState().open
    for (const item of menu.items)
      applyProps(entries.get(item.id) as HTMLElement, menu.getItemProps(item.id))
  }
  subscriptions.push(menu.subscribe(render))
  render()
  return { editor, el, menu, trigger, list, entries }
}
const key = (target: Element, k: string) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }))
const focusedId = () => document.activeElement?.id

describe('block type menu', () => {
  it('names the button with the current choice', () => {
    const { trigger } = setup()
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu')
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(trigger.getAttribute('aria-label')).toBe('Text style: Normal text')
  })

  it('opens from the keyboard and focuses the right item', async () => {
    const { trigger, menu, list } = setup()
    key(trigger, 'ArrowUp')
    await frame()
    expect(menu.getState().open).toBe(true)
    expect(trigger.getAttribute('aria-controls')).toBe('m-menu')
    expect(list.getAttribute('role')).toBe('menu')
    expect(focusedId()).toBe('m-item-heading3')
    menu.close({ focus: 'none' })
    key(trigger, 'Enter')
    await frame()
    expect(focusedId()).toBe('m-item-paragraph') // the checked item
  })

  it('moves with arrows, Home/End and typeahead; Escape returns to the button', async () => {
    const { trigger, menu, list } = setup()
    key(trigger, 'ArrowDown')
    await frame()
    key(document.activeElement as Element, 'ArrowDown')
    expect(focusedId()).toBe('m-item-heading1')
    key(document.activeElement as Element, 'End')
    expect(focusedId()).toBe('m-item-heading3')
    key(document.activeElement as Element, 'ArrowDown')
    expect(focusedId()).toBe('m-item-paragraph') // wraps
    key(document.activeElement as Element, 'h')
    expect(focusedId()).toBe('m-item-heading1')
    key(list, 'Escape')
    expect(menu.getState().open).toBe(false)
    expect(document.activeElement).toBe(trigger)
  })

  it('checks the current block and applies a choice', async () => {
    const { trigger, editor, el, entries } = setup()
    expect(entries.get('paragraph')?.getAttribute('aria-checked')).toBe('true')
    expect(entries.get('paragraph')?.getAttribute('role')).toBe('menuitemradio')
    key(trigger, 'Enter')
    await frame()
    key(document.activeElement as Element, 'ArrowDown')
    key(document.activeElement as Element, 'ArrowDown')
    key(document.activeElement as Element, 'Enter')
    expect(editor.isActive('heading', { level: 2 })).toBe(true)
    expect(el.contains(document.activeElement)).toBe(true)
    await frame()
    expect(trigger.getAttribute('aria-label')).toBe('Text style: Heading 2')
    expect(entries.get('heading2')?.getAttribute('aria-checked')).toBe('true')
  })

  it('choosing the current value changes nothing', () => {
    const { editor, menu } = setup()
    menu.select('heading2')
    expect(editor.isActive('heading', { level: 2 })).toBe(true)
    menu.select('heading2')
    expect(editor.isActive('heading', { level: 2 })).toBe(true)
  })

  it('closes on a click outside', () => {
    const { menu } = setup()
    menu.openMenu()
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    expect(menu.getState().open).toBe(false)
  })

  it('uses translated labels', () => {
    const labels = basicBlockTypeItems({ messages: uz, levels: [2, 3] }).map((i) => i.label)
    expect(labels).toEqual(['Oddiy matn', '2-darajali sarlavha', '3-darajali sarlavha'])
  })
})

describe('createMenu with actions', () => {
  it('uses menuitem without aria-checked for items without isActive, and runs them', () => {
    const el = document.createElement('div')
    document.body.append(el)
    const editor = createEditor({
      element: el,
      extensions: basic(),
      label: 'Text',
      content: doc('hello'),
    })
    editors.push(editor)
    let ran = 0
    const menu = createMenu(editor, {
      label: 'Table',
      items: [
        {
          id: 'act',
          label: 'Do it',
          command: () => (_state, dispatch) => {
            if (dispatch) ran++
            return true
          },
        },
        { id: 'never', label: 'Unavailable', command: () => () => false },
      ],
    })
    subscriptions.push(menu.subscribe(() => {}))
    const item = menu.getItemProps('act')
    expect(item.attrs.role).toBe('menuitem')
    expect(item.attrs['aria-checked']).toBeUndefined()
    expect(menu.getItemProps('never').attrs['aria-disabled']).toBe('true')
    expect(menu.getState().selected).toBeNull()
    expect(menu.getTriggerProps().attrs['aria-label']).toBe('Table')
    menu.openMenu()
    menu.select('act')
    expect(ran).toBe(1)
    expect(menu.getState().open).toBe(false)
  })
})
