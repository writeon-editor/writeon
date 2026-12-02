// @vitest-environment jsdom

import { act, render } from '@testing-library/react'
import type { UploadFn } from '@writeon/advanced'
import { advancedSchema } from '@writeon/advanced/schema'
import { createEditor, type DocJSON, type Editor } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import uz from '@writeon/ui/locales/uz'
import { createElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, h, nextTick } from 'vue'
import { mountAdvanced } from './advanced'
import { mountToolbar } from './index'
import { Advanced as ReactAdvanced } from './react'
import { Advanced as VueAdvanced } from './vue'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const editors: Editor[] = []
const cleanups: (() => void)[] = []
afterEach(() => {
  for (const off of cleanups.splice(0)) off()
  for (const e of editors.splice(0)) e.destroy()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

const doc: DocJSON = {
  type: 'doc',
  schemaVersion: 1,
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'hello' }] }],
}

const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0))
const frames = (): Promise<void> => new Promise((r) => setTimeout(r, 50))

function setup(withSchema = true) {
  const root = document.createElement('div')
  root.className = 'writeon-root'
  const host = document.createElement('div')
  const element = document.createElement('div')
  root.append(host, element)
  document.body.append(root)
  const editor = createEditor({
    extensions: withSchema ? [...basic(), advancedSchema()] : basic(),
    content: doc,
    label: 'Text',
    element,
  })
  editors.push(editor)
  return { editor, root, host }
}

function adv(...args: Parameters<typeof mountAdvanced>) {
  const mounted = mountAdvanced(...args)
  cleanups.push(() => mounted.destroy())
  return mounted
}

async function type(editor: Editor, text: string): Promise<void> {
  const view = editor.pm.view
  if (!view) throw new Error('not mounted')
  for (const ch of text) view.dispatch(view.state.tr.insertText(ch))
  await tick()
}

function key(editor: Editor, k: string): void {
  editor.pm.view?.dom.dispatchEvent(
    new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }),
  )
}

/** jsdom has no matchMedia: pretend to be a touch screen until the test ends. */
function touchScreen(): void {
  window.matchMedia = ((query: string) =>
    ({ matches: query === '(pointer: coarse)' }) as MediaQueryList) as typeof window.matchMedia
  cleanups.push(() => {
    ;(window as { matchMedia?: unknown }).matchMedia = undefined
  })
}

const button = (root: HTMLElement, label: string): HTMLButtonElement =>
  root.querySelector(`[role=toolbar] [aria-label="${label}"]`) as HTMLButtonElement

describe('mountAdvanced', () => {
  it('needs advancedSchema()', () => {
    const { editor, root } = setup(false)
    expect(() => mountAdvanced(root, editor)).toThrow(/advancedSchema/)
  })

  it('adds buttons to kit toolbars mounted before and after, and removes them', async () => {
    const { editor, root, host } = setup()
    mountToolbar(host, editor)
    const mounted = adv(root, editor)
    await mounted.ready
    for (const label of ['Image', 'Insert table', 'Task list', 'Code block'])
      expect(button(host, label)).not.toBeNull()
    expect(host.querySelectorAll('[role=toolbar] [tabindex="0"]').length).toBe(1)

    const second = document.createElement('div')
    root.append(second)
    mountToolbar(second, editor)
    expect(button(second, 'Task list')).not.toBeNull()

    mounted.destroy()
    expect(button(host, 'Task list')).toBeNull()
    expect(button(second, 'Task list')).toBeNull()
    expect(root.querySelector('.writeon-dialog')).toBeNull()
  })

  it('toggles a task list from the toolbar', async () => {
    const { editor, root, host } = setup()
    mountToolbar(host, editor)
    await adv(root, editor).ready
    editor.focus()
    const task = button(host, 'Task list')
    task.click()
    await tick()
    expect(editor.getJSON().content[0]?.type).toBe('taskList')
    expect(task.getAttribute('aria-pressed')).toBe('true')
  })

  it('inserts a table, then offers table actions inside it', async () => {
    const { editor, root, host } = setup()
    mountToolbar(host, editor, { messages: uz })
    await adv(root, editor, { messages: uz }).ready
    editor.focus()
    button(host, 'Jadval qo‘shish').click()
    await tick()
    expect(editor.getJSON().content.some((n) => n.type === 'table')).toBe(true)
    const trigger = button(host, 'Jadval')
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu')
    trigger.click()
    await frames()
    const addRow = Array.from(host.querySelectorAll('[role=menuitem]')).find(
      (item) => item.textContent === 'Pastga qator qo‘shish',
    ) as HTMLElement
    addRow.click()
    await tick()
    const table = editor.getJSON().content.find((n) => n.type === 'table')
    expect(table?.content?.length).toBe(4)
  })

  it('adds an image by address through the dialog, with alt text', async () => {
    const { editor, root, host } = setup()
    mountToolbar(host, editor)
    await adv(root, editor).ready
    editor.focus()
    button(host, 'Image').click()
    const dialog = root.querySelector('[role=dialog]') as HTMLElement
    expect(dialog.hidden).toBe(false)
    const [src, alt] = Array.from(dialog.querySelectorAll<HTMLInputElement>('.writeon-input'))
    if (!src || !alt) throw new Error('inputs')
    const submit = dialog.querySelector('[type=submit]') as HTMLButtonElement
    src.value = 'https://example.com/a.png'
    src.dispatchEvent(new Event('input'))
    submit.click()
    // Alt text is required unless the image is decorative.
    expect(dialog.querySelector('[role=alert]')?.textContent).toMatch(/Describe/)
    alt.value = 'A cat'
    alt.dispatchEvent(new Event('input'))
    submit.click()
    expect(dialog.hidden).toBe(true)
    const image = JSON.stringify(editor.getJSON())
    expect(image).toContain('"alt":"A cat"')
  })

  it('offers upload and address with an uploader, and announces refused files', async () => {
    const onUploadError = vi.fn()
    const upload: UploadFn = async () => 'https://example.com/x.png'
    const { editor, root, host } = setup()
    mountToolbar(host, editor)
    const mounted = adv(root, editor, { upload, onUploadError })
    await mounted.ready
    const trigger = button(host, 'Image')
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu')
    const items = Array.from(host.querySelectorAll('[role=menuitem]')).map((i) => i.textContent)
    expect(items).toContain('Upload from device')
    expect(items).toContain('Add by address')

    const { uploadImages } = await import('@writeon/advanced')
    uploadImages(editor, [new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' })])
    await tick()
    const alert = root.querySelector('.writeon-alert') as HTMLElement
    expect(alert.hidden).toBe(false)
    expect(alert.textContent).toContain('logo.svg')
    expect(onUploadError).toHaveBeenCalledOnce()
  })

  it('opens the slash menu, filters it and runs the chosen command', async () => {
    const { editor, root } = setup()
    await adv(root, editor, { messages: uz }).ready
    editor.focus()
    await type(editor, ' /')
    const list = root.querySelector('.writeon-suggest') as HTMLElement
    expect(list.hidden).toBe(false)
    expect(list.getAttribute('aria-label')).toBe('Buyruqlar')
    expect(list.querySelectorAll('[role=option] svg').length).toBeGreaterThan(5)
    await type(editor, 'jadv')
    expect(Array.from(list.querySelectorAll('[role=option]')).map((o) => o.textContent)).toEqual([
      'Jadval qo‘shish',
    ])
    key(editor, 'Enter')
    await tick()
    expect(editor.getJSON().content.some((n) => n.type === 'table')).toBe(true)
    expect(list.hidden).toBe(true)
    // A table cannot go inside a table, so the slash menu does not offer one there.
    await type(editor, '/jadv')
    expect(list.hidden).toBe(true)
  })

  it('lets the slash list be changed', async () => {
    const { editor, root } = setup()
    await adv(root, editor, { slash: (defaults) => defaults.slice(0, 2) }).ready
    editor.focus()
    await type(editor, ' /')
    expect(root.querySelectorAll('.writeon-suggest [role=option]').length).toBe(2)
  })

  it('suggests people for @ from an async source and inserts a mention', async () => {
    const { editor, root } = setup()
    const people = [
      { id: 'u1', label: 'Aziza', description: 'Dizayner' },
      { id: 'u2', label: 'Bobur' },
    ]
    await adv(root, editor, {
      mentions: async (query) => people.filter((p) => p.label.toLowerCase().startsWith(query)),
    }).ready
    editor.focus()
    await type(editor, ' @a')
    await tick()
    const lists = root.querySelectorAll<HTMLElement>('.writeon-suggest')
    const list = lists[lists.length - 1] as HTMLElement
    expect(list.hidden).toBe(false)
    expect(list.textContent).toBe('AzizaDizayner')
    key(editor, 'Enter')
    await tick()
    expect(JSON.stringify(editor.getJSON())).toContain('"type":"mention"')
  })

  it('renders the selection bubble as a labelled toolbar of marks', async () => {
    const { editor, root } = setup()
    await adv(root, editor).ready
    const bubble = root.querySelector('.writeon-bubble') as HTMLElement
    expect(bubble.hidden).toBe(true)
    const bar = bubble.querySelector('[role=toolbar]')
    expect(bar?.getAttribute('aria-label')).toBe('Selected text')
    expect(bar?.querySelector('[aria-label="Bold"]')).not.toBeNull()
  })

  it('has no bubble on touch screens unless asked', async () => {
    touchScreen()
    const { editor, root } = setup()
    await adv(root, editor).ready
    expect(root.querySelector('.writeon-bubble')).toBeNull()
    await adv(root, editor, { bubble: true }).ready
    expect(root.querySelector('.writeon-bubble')).not.toBeNull()
  })
})

describe('mobile toolbar', () => {
  it('docks above the keyboard while the editor has focus on a touch screen', async () => {
    touchScreen()
    const { editor, host } = setup()
    mountToolbar(host, editor)
    const toolbar = host.querySelector('.writeon-kit-toolbar') as HTMLElement
    expect(toolbar.hasAttribute('data-docked')).toBe(false)
    editor.focus()
    await tick()
    expect(toolbar.hasAttribute('data-docked')).toBe(true)
    expect(toolbar.style.getPropertyValue('--writeon-keyboard')).toBe('0px')
  })

  it('stays put with mobile: false', async () => {
    touchScreen()
    const { editor, host } = setup()
    mountToolbar(host, editor, { mobile: false })
    editor.focus()
    await tick()
    expect(host.querySelector('[data-docked]')).toBeNull()
  })
})

describe('wrappers', () => {
  it('React <Advanced> loads on mount and cleans up', async () => {
    const { editor, host } = setup()
    mountToolbar(host, editor)
    const view = render(createElement(ReactAdvanced, { editor }))
    await act(async () => {
      await frames()
    })
    expect(view.container.querySelector('.writeon-kit-advanced .writeon-dialog')).not.toBeNull()
    expect(button(host, 'Task list')).not.toBeNull()
    view.unmount()
    expect(button(host, 'Task list')).toBeNull()
  })

  it('Vue <Advanced> loads on mount and cleans up', async () => {
    const { editor, host } = setup()
    mountToolbar(host, editor)
    const mountPoint = document.createElement('div')
    document.body.append(mountPoint)
    const app = createApp({ render: () => h(VueAdvanced, { editor, messages: uz }) })
    app.mount(mountPoint)
    await nextTick()
    await frames()
    expect(mountPoint.querySelector('.writeon-kit-advanced .writeon-dialog')).not.toBeNull()
    expect(button(host, 'Vazifalar ro‘yxati')).not.toBeNull()
    app.unmount()
    expect(button(host, 'Vazifalar ro‘yxati')).toBeNull()
  })
})
