// @vitest-environment jsdom
import { createEditor, type DocJSON, type Editor } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import { TextSelection } from 'prosemirror-state'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  applyProps,
  basicToolbarItems,
  createLinkPopover,
  createToolbar,
  en,
  format,
  formatMessage,
  type Toolbar,
} from './index'
import ru from './locales/ru'
import uz from './locales/uz'
import { ariaShortcut, displayShortcut, matchesShortcut } from './platform'

const doc = (text: string): DocJSON => ({
  type: 'doc',
  schemaVersion: 1,
  content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
})
const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 20))

const editors: Editor[] = []
// Controllers listen on document while subscribed; unsubscribe after each test.
const subscriptions: (() => void)[] = []
afterEach(() => {
  for (const off of subscriptions.splice(0)) off()
  for (const e of editors.splice(0)) e.destroy()
  document.body.innerHTML = ''
})

function setup(text = 'hello world') {
  const el = document.createElement('div')
  document.body.append(el)
  const editor = createEditor({
    element: el,
    extensions: basic(),
    label: 'Text',
    content: doc(text),
  })
  editors.push(editor)
  return { editor, el }
}
const select = (editor: Editor, from: number, to: number) =>
  editor.run((state, dispatch) => {
    dispatch?.(state.tr.setSelection(TextSelection.create(state.doc, from, to)))
    return true
  })

/** Render a toolbar with plain DOM, the way a framework adapter would. */
function renderToolbar(toolbar: Toolbar) {
  const root = document.createElement('div')
  const buttons = new Map<string, HTMLButtonElement>()
  for (const item of toolbar.items) {
    const b = document.createElement('button')
    buttons.set(item.id, b)
    root.append(b)
  }
  document.body.append(root)
  const render = () => {
    applyProps(root, toolbar.getRootProps())
    for (const item of toolbar.items)
      applyProps(buttons.get(item.id) as HTMLElement, toolbar.getItemProps(item.id))
  }
  const off = toolbar.subscribe(render)
  subscriptions.push(off)
  render()
  return { root, buttons, off }
}

describe('platform shortcuts', () => {
  it('formats for Apple and others', () => {
    expect(ariaShortcut('Mod-Shift-s', true)).toBe('Meta+Shift+S')
    expect(ariaShortcut('Mod-Shift-s', false)).toBe('Control+Shift+S')
    expect(displayShortcut('Mod-b', true)).toBe('⌘B')
    expect(displayShortcut('Mod-Alt-2', false)).toBe('Ctrl+Alt+2')
    expect(matchesShortcut({ key: 'k', metaKey: true }, 'Mod-k', true)).toBe(true)
    expect(matchesShortcut({ key: 'k', ctrlKey: true }, 'Mod-k', true)).toBe(false)
    expect(matchesShortcut({ key: 'K', ctrlKey: true }, 'Mod-k', false)).toBe(true)
    expect(matchesShortcut({ key: 'k', ctrlKey: true, shiftKey: true }, 'Mod-k', false)).toBe(false)
  })
})

describe('basicToolbarItems', () => {
  it('uses English by default and translations when given', () => {
    expect(basicToolbarItems().find((i) => i.id === 'bold')?.label).toBe('Bold')
    expect(basicToolbarItems({ messages: uz }).find((i) => i.id === 'heading2')?.label).toBe(
      '2-darajali sarlavha',
    )
    expect(basicToolbarItems({ messages: ru }).find((i) => i.id === 'bold')?.label).toBe('Жирный')
  })

  it('can leave items out', () => {
    const ids = basicToolbarItems({ exclude: ['strike', 'code'] }).map((i) => i.id)
    expect(ids).not.toContain('strike')
    expect(ids).toContain('bold')
  })
})

describe('toolbar', () => {
  it('sets toolbar semantics and item attributes', () => {
    const { editor } = setup()
    const toolbar = createToolbar(editor, { items: basicToolbarItems() })
    const { root, buttons } = renderToolbar(toolbar)
    expect(root.getAttribute('role')).toBe('toolbar')
    expect(root.getAttribute('aria-label')).toBe('Formatting')
    const bold = buttons.get('bold') as HTMLButtonElement
    expect(bold.getAttribute('aria-pressed')).toBe('false')
    expect(bold.getAttribute('aria-keyshortcuts')).toBe('Control+B') // jsdom is not an Apple platform
    expect(bold.title).toBe('Bold (Ctrl+B)')
    expect(bold.type).toBe('button')
    // Plain actions are not toggles.
    expect((buttons.get('undo') as HTMLButtonElement).hasAttribute('aria-pressed')).toBe(false)
  })

  it('reflects editor state: pressed and disabled', async () => {
    const { editor } = setup()
    const toolbar = createToolbar(editor, { items: basicToolbarItems() })
    const { buttons } = renderToolbar(toolbar)
    expect((buttons.get('undo') as HTMLButtonElement).disabled).toBe(true)
    select(editor, 1, 6)
    ;(buttons.get('bold') as HTMLButtonElement).click()
    await tick()
    expect(buttons.get('bold')?.getAttribute('aria-pressed')).toBe('true')
    expect(buttons.get('bold')?.getAttribute('data-state')).toBe('on')
    expect((buttons.get('undo') as HTMLButtonElement).disabled).toBe(false)
  })

  it('has a single Tab stop and arrow-key navigation that skips disabled items', async () => {
    const { editor } = setup()
    const toolbar = createToolbar(editor, { items: basicToolbarItems() })
    const { root, buttons } = renderToolbar(toolbar)
    const tabStops = [...buttons.values()].filter((b) => b.tabIndex === 0)
    expect(tabStops).toHaveLength(1)
    // undo/redo are disabled at the start, so the first stop is H1.
    expect(tabStops[0]).toBe(buttons.get('heading1'))

    const h1 = buttons.get('heading1') as HTMLButtonElement
    h1.focus()
    h1.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    expect(document.activeElement?.getAttribute('data-rte-item')).toBe('heading2')
    await tick()
    expect(buttons.get('heading2')?.tabIndex).toBe(0)
    expect(h1.tabIndex).toBe(-1)
    ;(document.activeElement as HTMLElement).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'End', bubbles: true }),
    )
    // clearFormatting is disabled (nothing to clear), so End stops at the last enabled item.
    expect(document.activeElement?.getAttribute('data-rte-item')).toBe('blockquote')
    ;(document.activeElement as HTMLElement).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Home', bubbles: true }),
    )
    expect(document.activeElement?.getAttribute('data-rte-item')).toBe('heading1')
  })

  it('includes custom items (such as the link trigger) in arrow navigation', () => {
    const { editor } = setup()
    const toolbar = createToolbar(editor, {
      items: basicToolbarItems({ exclude: ['undo', 'redo'] }),
    })
    const { root, buttons } = renderToolbar(toolbar)
    const custom = document.createElement('button')
    root.append(custom)
    const render = () =>
      applyProps(
        custom,
        toolbar.getCustomItemProps('link', { attrs: { 'aria-label': 'Link' }, on: {} }),
      )
    subscriptions.push(toolbar.subscribe(render))
    render()
    expect(custom.tabIndex).toBe(-1)
    expect(custom.getAttribute('aria-label')).toBe('Link')
    ;(buttons.get('heading1') as HTMLButtonElement).focus()
    ;(document.activeElement as HTMLElement).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'End', bubbles: true }),
    )
    expect(document.activeElement).toBe(custom)
    // Focusing it moves the single Tab stop to it.
    expect(custom.tabIndex).toBe(0)
    expect((buttons.get('heading1') as HTMLButtonElement).tabIndex).toBe(-1)
  })

  it('puts the first Tab stop on a custom item rendered before the built-in ones', async () => {
    const { editor } = setup()
    const toolbar = createToolbar(editor, {
      items: basicToolbarItems({ exclude: ['undo', 'redo'] }),
    })
    // A custom item (like the kit's text style menu) first in the DOM.
    const root = document.createElement('div')
    document.body.append(root)
    const custom = document.createElement('button')
    root.append(custom)
    const buttons = toolbar.items.map((item) => {
      const button = document.createElement('button')
      root.append(button)
      return { id: item.id, button }
    })
    const render = () => {
      applyProps(root, toolbar.getRootProps())
      applyProps(custom, toolbar.getCustomItemProps('style', { attrs: {}, on: {} }))
      for (const { id, button } of buttons) applyProps(button, toolbar.getItemProps(id))
    }
    subscriptions.push(toolbar.subscribe(render))
    render()
    await tick()
    expect(custom.tabIndex).toBe(0)
    expect(buttons.filter(({ button }) => button.tabIndex === 0)).toHaveLength(0)
  })

  it('keeps the editor selection on mouse down', () => {
    const { editor } = setup()
    const toolbar = createToolbar(editor, { items: basicToolbarItems() })
    const { buttons } = renderToolbar(toolbar)
    const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    buttons.get('bold')?.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
  })

  it('does not touch the editor when it is destroyed right after the first render', async () => {
    const { editor } = setup()
    renderToolbar(createToolbar(editor, { items: basicToolbarItems() }))
    // Same tick: the toolbar's deferred first-render refresh is still queued.
    editor.destroy()
    await tick() // an unhandled "destroyed" error would fail the test
  })

  it('stops following the editor when nobody listens', () => {
    const { editor } = setup()
    const toolbar = createToolbar(editor, { items: basicToolbarItems() })
    const { off } = renderToolbar(toolbar)
    off()
    select(editor, 1, 6)
    editor.run((s, d) => {
      d?.(
        s.tr.addMark(
          1,
          6,
          (s.schema.marks.bold as NonNullable<typeof s.schema.marks.bold>).create(),
        ),
      )
      return true
    })
    // Still correct on read, computed on demand.
    expect(toolbar.getState().active.bold).toBe(true)
  })
})

describe('link popover', () => {
  function renderLink(editor: Editor, options = {}) {
    const link = createLinkPopover(editor, { idPrefix: 'l', ...options })
    const trigger = document.createElement('button')
    const form = document.createElement('form')
    const input = document.createElement('input')
    const remove = document.createElement('button')
    const error = document.createElement('p')
    form.append(input, remove, error)
    document.body.append(trigger, form)
    const render = () => {
      applyProps(trigger, link.getTriggerProps())
      applyProps(form, link.getFormProps())
      applyProps(input, link.getInputProps())
      applyProps(remove, link.getRemoveProps())
      applyProps(error, link.getErrorProps())
      error.textContent = link.getState().error ?? ''
    }
    const off = link.subscribe(render)
    subscriptions.push(off)
    render()
    return { link, trigger, form, input, remove, error, off }
  }

  it('opens, refuses unsafe URLs with an alert, applies safe ones', async () => {
    const { editor } = setup()
    select(editor, 1, 6)
    const { link, trigger, form, input, error } = renderLink(editor)
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    trigger.click()
    await tick()
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(trigger.getAttribute('aria-controls')).toBe('l-form')
    expect(form.getAttribute('role')).toBe('group')
    expect(document.activeElement).toBe(input)

    input.value = 'javascript:alert(1)'
    input.dispatchEvent(new Event('input'))
    form.dispatchEvent(new Event('submit', { cancelable: true }))
    await tick()
    expect(link.getState().error).toMatch(/not allowed/)
    expect(error.getAttribute('role')).toBe('alert')
    expect(error.hidden).toBe(false)
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(input.getAttribute('aria-describedby')).toBe('l-error')

    input.value = 'https://example.com'
    input.dispatchEvent(new Event('input'))
    expect(link.getState().error).toBeNull()
    form.dispatchEvent(new Event('submit', { cancelable: true }))
    await tick()
    expect(link.getState().open).toBe(false)
    expect(editor.isActive('link', { href: 'https://example.com' })).toBe(true)
  })

  it('closes on a press outside the form and its button, not inside', async () => {
    const { editor } = setup()
    select(editor, 1, 6)
    const { link, trigger, input } = renderLink(editor)
    const elsewhere = document.createElement('button')
    document.body.append(elsewhere)
    const press = (target: Element) =>
      target.dispatchEvent(new Event('pointerdown', { bubbles: true }))

    trigger.click()
    await tick()
    press(input)
    press(trigger)
    expect(link.getState().open).toBe(true)

    elsewhere.focus()
    press(elsewhere)
    expect(link.getState().open).toBe(false)
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    // Focus stays where the press put it, not back in the editor.
    expect(document.activeElement).toBe(elsewhere)
    elsewhere.remove()
  })

  it('edits and removes an existing link', async () => {
    const { editor } = setup()
    select(editor, 1, 6)
    editor.run((s, d) => {
      d?.(
        s.tr.addMark(
          1,
          6,
          (s.schema.marks.link as NonNullable<typeof s.schema.marks.link>).create({ href: '/old' }),
        ),
      )
      return true
    })
    select(editor, 3, 3)
    const { link, remove } = renderLink(editor)
    await tick()
    expect(link.getState().isEditing).toBe(true)
    link.openPopover()
    expect(link.getState().href).toBe('/old')
    expect(remove.hidden).toBe(false)
    remove.click()
    expect(editor.isActive('link')).toBe(false)
  })

  it('Escape closes and returns focus to the editor', async () => {
    const { editor, el } = setup()
    const { link, input } = renderLink(editor)
    link.openPopover()
    await tick()
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    )
    expect(link.getState().open).toBe(false)
    expect(el.contains(document.activeElement)).toBe(true)
  })

  it('opens with Mod-k from the editor, and the shortcut can be turned off', async () => {
    const { editor, el } = setup()
    const { link, off } = renderLink(editor)
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }))
    expect(link.getState().open).toBe(true)
    off()

    const { editor: e2, el: el2 } = setup()
    const { link: noShortcut } = renderLink(e2, { shortcut: false })
    el2.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }))
    expect(noShortcut.getState().open).toBe(false)
    expect(noShortcut.getTriggerProps().attrs['aria-keyshortcuts']).toBeUndefined()
  })

  it('ignores the shortcut outside the editor', () => {
    const { editor } = setup()
    const { link } = renderLink(editor)
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }),
    )
    expect(link.getState().open).toBe(false)
  })
})

describe('stable snapshots', () => {
  it('getState returns the same object until something changes (no subscribers)', () => {
    const { editor } = setup()
    const link = createLinkPopover(editor)
    const toolbar = createToolbar(editor, { items: basicToolbarItems() })
    expect(link.getState()).toBe(link.getState())
    expect(toolbar.getState()).toBe(toolbar.getState())
    link.setHref('x')
    expect(link.getState().href).toBe('x')
  })
})

describe('formatMessage()', () => {
  it('fills placeholders and keeps unknown ones', () => {
    expect(formatMessage('Heading {level} of {max}', { level: 2 })).toBe('Heading 2 of {max}')
  })

  it('format() is the deprecated name: same result, one warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(format('{n} items', { n: 3 })).toBe('3 items')
    expect(format('{n} items', { n: 4 })).toBe('4 items')
    expect(warn).toHaveBeenCalledTimes(1)
    warn.mockRestore()
  })
})

describe('locales', () => {
  it('every language loads the same way, English too', async () => {
    const load = {
      en: () => import('./locales/en'),
      uz: () => import('./locales/uz'),
      ru: () => import('./locales/ru'),
    }
    for (const lang of ['en', 'uz', 'ru'] as const) {
      const messages = (await load[lang]()).default
      expect(Object.keys(messages).sort()).toEqual(Object.keys(en).sort())
    }
    expect((await load.en()).default).toBe(en)
  })
})
