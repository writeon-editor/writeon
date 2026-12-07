// @vitest-environment jsdom

import { act, render } from '@testing-library/react'
import { insertImage, type UploadFn } from '@writeon/advanced'
import { fontFamily, highlight, textAlign, textColor } from '@writeon/advanced/formatting'
import { advancedSchema } from '@writeon/advanced/schema'
import { video } from '@writeon/advanced/video'
import { createEditor, type DocJSON, type Editor } from '@writeon/core'
import type { Extension } from '@writeon/core/extension'
import { basic } from '@writeon/core/presets'
import uz from '@writeon/ui/locales/uz'
import { NodeSelection, TextSelection } from 'prosemirror-state'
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

function setup(withSchema = true, extra: readonly Extension[] = []) {
  const root = document.createElement('div')
  root.className = 'writeon-root'
  const host = document.createElement('div')
  const element = document.createElement('div')
  root.append(host, element)
  document.body.append(root)
  const editor = createEditor({
    extensions: withSchema ? [...basic(), advancedSchema(), ...extra] : basic(),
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
    const textBubble = '.writeon-bubble:not(.writeon-image-bar)'
    expect(root.querySelector(textBubble)).toBeNull()
    // The image toolbar stays: an image has no native menu to compete with.
    expect(root.querySelector('.writeon-image-bar')).not.toBeNull()
    await adv(root, editor, { bubble: true }).ready
    expect(root.querySelector(textBubble)).not.toBeNull()
  })
})

describe('formatting menus', () => {
  const colors = [
    { id: 'red', label: 'Red', value: '#b91c1c' },
    { id: 'muted', label: 'Gray', value: '#475467' },
  ]
  const fonts = [{ id: 'serif', label: 'Serif', css: 'Georgia, serif' }]
  const trigger = (host: HTMLElement, name: string): HTMLButtonElement =>
    host.querySelector(`[role=toolbar] [aria-label^="${name}"]`) as HTMLButtonElement
  const choose = async (host: HTMLElement, name: string, label: string): Promise<void> => {
    trigger(host, name).click()
    await frames()
    const menu = trigger(host, name).parentElement as HTMLElement
    const option = Array.from(menu.querySelectorAll('[role=menuitemradio]')).find(
      (item) => item.textContent === label,
    ) as HTMLElement
    option.click()
    await tick()
  }
  const selectAll = (editor: Editor): void => {
    const view = editor.pm.view
    if (!view) throw new Error('not mounted')
    view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, 1, 6)))
  }

  it('shows no font, colour or alignment menu without their extensions', async () => {
    const { editor, root, host } = setup()
    mountToolbar(host, editor)
    await adv(root, editor).ready
    for (const name of ['Font', 'Text color', 'Highlight', 'Text alignment'])
      expect(trigger(host, name)).toBeNull()
  })

  it('aligns the paragraph, and the button shows the alignment', async () => {
    const { editor, root, host } = setup(true, [textAlign()])
    mountToolbar(host, editor)
    await adv(root, editor).ready
    editor.focus()
    expect(trigger(host, 'Text alignment').getAttribute('aria-label')).toBe(
      'Text alignment: Align left',
    )
    const before = trigger(host, 'Text alignment').querySelector('svg')?.innerHTML
    await choose(host, 'Text alignment', 'Justify')
    expect(editor.getJSON().content[0]?.attrs?.align).toBe('justify')
    expect(trigger(host, 'Text alignment').getAttribute('aria-label')).toBe(
      'Text alignment: Justify',
    )
    expect(trigger(host, 'Text alignment').querySelector('svg')?.innerHTML).not.toBe(before)
    await choose(host, 'Text alignment', 'Align left')
    expect(editor.getJSON().content[0]?.attrs?.align).toBe(null)
  })

  it('colours the selection from the palette, with swatches, and removes it', async () => {
    const { editor, root, host } = setup(true, [textColor({ colors })])
    mountToolbar(host, editor)
    await adv(root, editor).ready
    editor.focus()
    selectAll(editor)
    trigger(host, 'Text color').click()
    await frames()
    const menu = trigger(host, 'Text color').parentElement as HTMLElement
    const items = Array.from(menu.querySelectorAll('[role=menuitemradio]'))
    expect(items.map((item) => item.textContent)).toEqual(['Default color', 'Red', 'Gray'])
    const swatch = items[1]?.querySelector('.writeon-swatch') as HTMLElement
    expect(swatch.style.getPropertyValue('--writeon-swatch')).toBe('#b91c1c')
    expect(swatch.getAttribute('aria-hidden')).toBe('true')
    ;(items[1] as HTMLElement).click()
    await tick()
    expect(editor.getJSON().content[0]?.content?.[0]?.marks).toEqual([
      { type: 'textColor', attrs: { color: 'red' } },
    ])
    expect(trigger(host, 'Text color').style.getPropertyValue('--writeon-swatch')).toBe('#b91c1c')
    await choose(host, 'Text color', 'Default color')
    expect(editor.getJSON().content[0]?.content?.[0]?.marks).toBeUndefined()
    expect(trigger(host, 'Text color').style.getPropertyValue('--writeon-swatch')).toBe('')
  })

  it('highlights the selection, next to the text colour, and removes it', async () => {
    const { editor, root, host } = setup(true, [textColor({ colors }), highlight()])
    mountToolbar(host, editor)
    await adv(root, editor).ready
    editor.focus()
    selectAll(editor)
    const button = trigger(host, 'Highlight')
    expect(button.classList.contains('writeon-highlight-trigger')).toBe(true)
    // Right after the text colour menu.
    expect(trigger(host, 'Text color').closest('.writeon-item')?.nextElementSibling).toBe(
      button.closest('.writeon-item'),
    )
    expect(button.getAttribute('aria-label')).toBe('Highlight: No highlight')
    button.click()
    await frames()
    const menu = button.parentElement as HTMLElement
    const items = Array.from(menu.querySelectorAll('[role=menuitemradio]'))
    expect(items.map((item) => item.textContent)).toEqual([
      'No highlight',
      'Yellow',
      'Green',
      'Blue',
      'Pink',
    ])
    expect(items[0]?.querySelector('.writeon-swatch')?.hasAttribute('data-empty')).toBe(true)
    const swatch = items[1]?.querySelector('.writeon-swatch') as HTMLElement
    expect(swatch.style.getPropertyValue('--writeon-swatch')).toBe('#FEF08A')
    ;(items[3] as HTMLElement).click()
    await tick()
    expect(editor.getJSON().content[0]?.content?.[0]?.marks).toEqual([
      { type: 'highlight', attrs: { color: 'blue' } },
    ])
    expect(button.getAttribute('aria-label')).toBe('Highlight: Blue')
    expect(button.style.getPropertyValue('--writeon-swatch')).toBe('#BFDBFE')
    await choose(host, 'Highlight', 'No highlight')
    expect(editor.getJSON().content[0]?.content?.[0]?.marks).toBeUndefined()
    expect(button.style.getPropertyValue('--writeon-swatch')).toBe('')
  })

  it('sets the font of the selection', async () => {
    const { editor, root, host } = setup(true, [fontFamily({ fonts })])
    mountToolbar(host, editor)
    await adv(root, editor).ready
    editor.focus()
    selectAll(editor)
    await choose(host, 'Font', 'Serif')
    expect(editor.getJSON().content[0]?.content?.[0]?.marks).toEqual([
      { type: 'fontFamily', attrs: { font: 'serif' } },
    ])
  })

  it('formatting: false leaves them out; messages translate them', async () => {
    const off = setup(true, [textAlign(), textColor({ colors })])
    mountToolbar(off.host, off.editor)
    await adv(off.root, off.editor, { formatting: false }).ready
    expect(trigger(off.host, 'Text alignment')).toBeNull()
    expect(trigger(off.host, 'Text color')).toBeNull()
    expect(trigger(off.host, 'Highlight')).toBeNull()

    const on = setup(true, [textAlign(), textColor({ colors }), highlight()])
    mountToolbar(on.host, on.editor, { messages: uz })
    await adv(on.root, on.editor, { messages: uz }).ready
    expect(trigger(on.host, 'Tekislash')).not.toBeNull()
    expect(trigger(on.host, 'Matn rangi')).not.toBeNull()
    expect(trigger(on.host, 'Fon rangi')).not.toBeNull()
  })
})

describe('image menu', () => {
  // jsdom loads no images: every <img> is 800 × 600.
  const natural = (): void => {
    vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(800)
    vi.spyOn(HTMLImageElement.prototype, 'naturalHeight', 'get').mockReturnValue(600)
  }
  const IMAGE = 7 // after the paragraph "hello"
  async function withImage(options: Parameters<typeof mountAdvanced>[2] = {}) {
    natural()
    const { editor, root, host } = setup()
    mountToolbar(host, editor)
    await adv(root, editor, options).ready
    editor.focus()
    const { state } = editor.pm
    editor.pm.view?.dispatch(state.tr.setSelection(TextSelection.create(state.doc, 6)))
    editor.run(
      insertImage({ src: 'https://example.com/a.png', alt: 'A cat', width: 400, height: 300 }),
    )
    await tick()
    return { editor, root, host }
  }
  const select = async (editor: Editor): Promise<void> => {
    const { state } = editor.pm
    editor.pm.view?.dispatch(state.tr.setSelection(NodeSelection.create(state.doc, IMAGE)))
    await tick()
  }
  const imageAttrs = (editor: Editor) => editor.pm.state.doc.nodeAt(IMAGE)?.attrs
  const trigger = (host: HTMLElement): HTMLButtonElement =>
    host.querySelector('[role=toolbar] [aria-label^="Image"]') as HTMLButtonElement

  it('adds an image while none is selected', async () => {
    const { editor, host } = await withImage()
    editor.pm.view?.dispatch(
      editor.pm.state.tr.setSelection(TextSelection.create(editor.pm.state.doc, 1)),
    )
    await tick()
    expect(trigger(host).getAttribute('aria-label')).toBe('Image')
    expect(trigger(host).getAttribute('aria-haspopup')).toBe('dialog')
  })

  it('sizes the selected image, and shows the current size', async () => {
    const { editor, root, host } = await withImage()
    await select(editor)
    expect(trigger(host).getAttribute('aria-label')).toBe('Image options: 50%')
    expect(trigger(host).getAttribute('aria-haspopup')).toBe('menu')
    trigger(host).click()
    await frames()
    const menu = trigger(host).parentElement?.querySelector(
      '[role=menu]:not([hidden])',
    ) as HTMLElement
    const items = Array.from(menu.querySelectorAll<HTMLElement>('[role^=menuitem]'))
    expect(
      items.map((i) => [i.textContent, i.getAttribute('role'), i.getAttribute('aria-checked')]),
    ).toEqual([
      ['Edit image…', 'menuitem', null],
      ['Original size', 'menuitemradio', 'false'],
      ['75%', 'menuitemradio', 'false'],
      ['50%', 'menuitemradio', 'true'],
      ['25%', 'menuitemradio', 'false'],
    ])
    items[4]?.click()
    await tick()
    expect(imageAttrs(editor)).toMatchObject({ width: 200, height: 150, alt: 'A cat' })
    expect(trigger(host).getAttribute('aria-label')).toBe('Image options: 25%')
    // "Edit image…" opens the dialog for the selected image.
    trigger(host).click()
    await frames()
    ;(trigger(host).parentElement?.querySelector('[data-item=image-edit]') as HTMLElement).click()
    await tick()
    const dialog = root.querySelector('[role=dialog]') as HTMLElement
    expect(dialog.hidden).toBe(false)
    expect(dialog.textContent).toContain('Edit image')
  })

  it('uses the messages', async () => {
    const { editor, host } = await withImage({ messages: uz })
    await select(editor)
    expect(trigger(host)).toBeNull() // the label is in Uzbek now
    const button = host.querySelector('[role=toolbar] [aria-label^="Rasm sozlamalari"]')
    expect(button?.getAttribute('aria-label')).toBe('Rasm sozlamalari: 50%')
  })

  it('works with an uploader too', async () => {
    const upload: UploadFn = async () => 'https://example.com/x.png'
    const { editor, host } = await withImage({ upload })
    expect(trigger(host).getAttribute('aria-haspopup')).toBe('menu') // upload or address
    await select(editor)
    expect(trigger(host).getAttribute('aria-label')).toBe('Image options: 50%')
  })

  it('shows a toolbar next to the selected image: edit, sizes, delete', async () => {
    const { editor, root } = await withImage()
    const bar = root.querySelector('.writeon-image-bar') as HTMLElement
    editor.pm.view?.dispatch(
      editor.pm.state.tr.setSelection(TextSelection.create(editor.pm.state.doc, 1)),
    )
    await tick()
    expect(bar.hidden).toBe(true) // text selected, not the image
    await select(editor)
    expect(bar.hidden).toBe(false)
    const toolbar = bar.querySelector('[role=toolbar]') as HTMLElement
    expect(toolbar.getAttribute('aria-label')).toBe('Image options')
    const buttons = Array.from(bar.querySelectorAll<HTMLButtonElement>('button'))
    expect(
      buttons.map((b) => [b.getAttribute('aria-label'), b.getAttribute('aria-pressed')]),
    ).toEqual([
      ['Edit image…', null],
      ['Original size', 'false'],
      ['75%', 'false'],
      ['50%', 'true'],
      ['25%', 'false'],
      ['Delete image', null],
    ])
    buttons[2]?.click()
    await tick()
    expect(imageAttrs(editor)).toMatchObject({ width: 600, height: 450 })
    expect(buttons[2]?.getAttribute('aria-pressed')).toBe('true')
    buttons[5]?.click()
    await tick()
    expect(JSON.stringify(editor.getJSON())).not.toContain('"image"')
    expect(bar.hidden).toBe(true)
  })

  it('leaves the image toolbar out with imageToolbar: false', async () => {
    const { editor, root } = await withImage({ imageToolbar: false })
    await select(editor)
    expect(root.querySelector('.writeon-image-bar')).toBeNull()
  })

  it('turns on the resize handle unless imageResize is false', async () => {
    const on = await withImage()
    expect(
      on.editor.pm.view?.dom.querySelector('.writeon-image > .writeon-image-handle'),
    ).not.toBeNull()
    const off = await withImage({ imageResize: false })
    expect(off.editor.pm.view?.dom.querySelector('.writeon-image')).toBeNull()
    expect(off.editor.pm.view?.dom.querySelector('img')).not.toBeNull()
  })
})

describe('video', () => {
  const ID = 'dQw4w9WgXcQ'
  const videos = (editor: Editor) =>
    (editor.getJSON().content ?? []).filter((n) => n.type === 'video').map((n) => n.attrs)
  async function withVideo(options: Parameters<typeof mountAdvanced>[2] = {}) {
    const { editor, root, host } = setup(true, [video()])
    mountToolbar(host, editor)
    await adv(root, editor, options).ready
    editor.focus()
    return { editor, root, host }
  }
  const dialogOf = (root: HTMLElement) => root.querySelector('.writeon-video-dialog') as HTMLElement
  const fill = (input: HTMLInputElement | undefined, value: string): void => {
    if (!input) throw new Error('input')
    input.value = value
    input.dispatchEvent(new Event('input'))
  }

  it('has no video button, / command or dialog without video()', async () => {
    const { editor, root, host } = setup()
    mountToolbar(host, editor)
    await adv(root, editor).ready
    expect(button(host, 'Video')).toBeNull()
    expect(dialogOf(root)).toBeNull()
    editor.focus()
    await type(editor, ' /vid')
    expect((root.querySelector('.writeon-suggest') as HTMLElement).hidden).toBe(true)
  })

  it('adds a video from a link through the toolbar button and dialog', async () => {
    const { editor, root, host } = await withVideo()
    const trigger = button(host, 'Video')
    expect(trigger.disabled).toBe(false)
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog')
    trigger.click()
    const dialog = dialogOf(root)
    expect(dialog.hidden).toBe(false)
    expect(dialog.getAttribute('role')).toBe('dialog')
    expect(dialog.textContent).toContain('A link from YouTube, Vimeo.')
    const [url, title] = Array.from(dialog.querySelectorAll<HTMLInputElement>('.writeon-input'))
    const submit = dialog.querySelector('[type=submit]') as HTMLButtonElement
    expect(submit.textContent).toBe('Insert')
    fill(url, 'https://example.com/clip')
    submit.click()
    expect(dialog.querySelector('[role=alert]')?.textContent).toBe(
      'This link is not supported. Use a link from YouTube, Vimeo.',
    )
    expect(url?.getAttribute('aria-invalid')).toBe('true')
    fill(url, `https://youtu.be/${ID}?t=42`)
    fill(title, 'Launch day')
    submit.click()
    expect(dialog.hidden).toBe(true)
    expect(videos(editor)).toEqual([
      { provider: 'youtube', id: ID, title: 'Launch day', start: 42 },
    ])
  })

  it('offers Video in the / menu', async () => {
    const { editor, root } = await withVideo({ messages: uz })
    await type(editor, ' /vid')
    const list = root.querySelector('.writeon-suggest') as HTMLElement
    const options = Array.from(list.querySelectorAll('[role=option]'))
    expect(options.map((o) => o.textContent)).toEqual(['Video'])
    expect(options[0]?.querySelector('svg')).not.toBeNull()
    key(editor, 'Enter')
    await tick()
    const dialog = dialogOf(root)
    expect(dialog.hidden).toBe(false)
    expect(dialog.textContent).toContain('Manbalar: YouTube, Vimeo.')
    expect(dialog.querySelector('[type=submit]')?.textContent).toBe('Qo‘shish')
    // The typed "/vid" is gone, so the video replaces the empty paragraph.
    const [url] = Array.from(dialog.querySelectorAll<HTMLInputElement>('.writeon-input'))
    fill(url, 'https://vimeo.com/76979871')
    ;(dialog.querySelector('[type=submit]') as HTMLButtonElement).click()
    expect(videos(editor)).toEqual([
      { provider: 'vimeo', id: '76979871', title: null, start: null },
    ])
    expect(JSON.stringify(editor.getJSON())).not.toContain('/vid')
  })

  it('shows a toolbar next to the selected video: edit and delete', async () => {
    const { editor, root, host } = await withVideo()
    editor.run(
      (state, dispatch) => (
        dispatch?.(state.tr.setSelection(TextSelection.create(state.doc, 6))), true
      ),
    )
    const { insertVideo } = await import('@writeon/advanced/video')
    editor.run(insertVideo({ provider: 'youtube', id: ID, title: 'Old' }))
    await tick()
    const bar = root.querySelector('.writeon-video-bar') as HTMLElement
    expect(bar.hidden).toBe(true)
    const at = 7 // after the paragraph "hello"
    editor.pm.view?.dispatch(
      editor.pm.state.tr.setSelection(NodeSelection.create(editor.pm.state.doc, at)),
    )
    await tick()
    expect(bar.hidden).toBe(false)
    expect(bar.querySelector('[role=toolbar]')?.getAttribute('aria-label')).toBe('Video options')
    const buttons = Array.from(bar.querySelectorAll<HTMLButtonElement>('button'))
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Edit video…',
      'Delete video',
    ])
    // The toolbar button edits the selected video too.
    expect(button(host, 'Edit video')).not.toBeNull()
    buttons[0]?.click()
    await tick()
    const dialog = dialogOf(root)
    expect(dialog.hidden).toBe(false)
    expect(dialog.querySelector('.writeon-dialog-title')?.textContent).toBe('Edit video')
    const [url, title] = Array.from(dialog.querySelectorAll<HTMLInputElement>('.writeon-input'))
    expect(url?.value).toBe(`https://www.youtube.com/watch?v=${ID}`)
    expect(title?.value).toBe('Old')
    fill(title, 'New')
    ;(dialog.querySelector('[type=submit]') as HTMLButtonElement).click()
    expect(videos(editor)).toEqual([{ provider: 'youtube', id: ID, title: 'New', start: null }])
    editor.pm.view?.dispatch(
      editor.pm.state.tr.setSelection(NodeSelection.create(editor.pm.state.doc, at)),
    )
    await tick()
    buttons[1]?.click()
    await tick()
    expect(videos(editor)).toEqual([])
    expect(bar.hidden).toBe(true)
  })

  it('video: false leaves the video UI out', async () => {
    const { editor, root, host } = await withVideo({ video: false })
    expect(button(host, 'Video')).toBeNull()
    expect(dialogOf(root)).toBeNull()
    expect(root.querySelector('.writeon-video-bar')).toBeNull()
    await type(editor, ' /vid')
    expect((root.querySelector('.writeon-suggest') as HTMLElement).hidden).toBe(true)
  })

  it('removes the video UI on destroy, also when destroyed before it loaded', async () => {
    const { editor, root, host } = setup(true, [video()])
    mountToolbar(host, editor)
    const early = mountAdvanced(root, editor)
    early.destroy()
    await early.ready
    expect(dialogOf(root)).toBeNull()
    expect(button(host, 'Video')).toBeNull()
    const mounted = mountAdvanced(root, editor)
    await mounted.ready
    expect(dialogOf(root)).not.toBeNull()
    mounted.destroy()
    expect(dialogOf(root)).toBeNull()
    expect(root.querySelector('.writeon-video-bar')).toBeNull()
    expect(button(host, 'Video')).toBeNull()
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
