// @vitest-environment jsdom
import { advancedSchema } from '@writeon/advanced/schema'
import { defineVideoProvider, video, vimeo, youtube } from '@writeon/advanced/video'
import { createEditor, type DocJSON, type Editor, type NodeJSON } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import { NodeSelection, TextSelection } from 'prosemirror-state'
import { afterEach, describe, expect, it } from 'vitest'
import { applyProps } from './dom'
import uz from './locales/uz'
import { createVideoDialog, type VideoDialog } from './video-dialog'

const editors: Editor[] = []
const offs: (() => void)[] = []
const dialogs: VideoDialog[] = []
afterEach(() => {
  // An open dialog listens for Escape on the document.
  for (const dialog of dialogs.splice(0)) dialog.close()
  for (const off of offs.splice(0)) off()
  for (const e of editors.splice(0)) e.destroy()
  document.body.innerHTML = ''
})

const ID = 'dQw4w9WgXcQ'
const p = (text?: string): NodeJSON =>
  text ? { type: 'paragraph', content: [{ type: 'text', text }] } : { type: 'paragraph' }
const vid = (attrs: Record<string, unknown>): NodeJSON => ({
  type: 'video',
  attrs: { title: null, start: null, ...attrs },
})
const docOf = (...content: NodeJSON[]): DocJSON => ({ type: 'doc', schemaVersion: 1, content })

const old = defineVideoProvider({
  name: 'old',
  label: 'Old',
  id: /^\d+$/,
  fromUrl: (url) => url.match(/^https:\/\/old\.example\/(\d+)$/)?.[1] ?? null,
  embed: (id) => `https://old.example/embed/${id}`,
  insertable: false,
})

function setup(
  content = docOf(p()),
  extensions = [...basic(), advancedSchema(), video({ providers: [youtube(), vimeo(), old] })],
): { editor: Editor; dialog: VideoDialog } {
  const element = document.createElement('div')
  document.body.append(element)
  const editor = createEditor({ extensions, content, label: 'Text', element })
  editors.push(editor)
  const dialog = createVideoDialog(editor, { idPrefix: 'vid' })
  dialogs.push(dialog)
  offs.push(dialog.subscribe(() => {}))
  return { editor, dialog }
}

const selectFirst = (editor: Editor, type = 'video'): void => {
  let at = -1
  editor.pm.state.doc.descendants((node, pos) => {
    if (at < 0 && node.type.name === type) at = pos
  })
  editor.pm.view?.dispatch(
    editor.pm.state.tr.setSelection(NodeSelection.create(editor.pm.state.doc, at)),
  )
}

const videos = (editor: Editor) =>
  (editor.getJSON().content ?? []).filter((node) => node.type === 'video').map((n) => n.attrs)

describe('createVideoDialog', () => {
  it('is unavailable without video() and does not open', () => {
    const { dialog } = setup(docOf(p()), [...basic(), advancedSchema()])
    expect(dialog.getState().available).toBe(false)
    expect(dialog.getTriggerProps().attrs.disabled).toBe(true)
    dialog.openDialog()
    expect(dialog.getState().open).toBe(false)
    expect(dialog.apply()).toBe(false)
  })

  it('lists the insertable providers only', () => {
    const { dialog } = setup()
    expect(dialog.getState().providers).toEqual(['YouTube', 'Vimeo'])
    // The same array on every snapshot, so the state does not change for nothing.
    expect(dialog.getState().providers).toBe(dialog.getState().providers)
  })

  it('inserts a video from a link, with its start and title', () => {
    const { editor, dialog } = setup()
    dialog.openDialog()
    expect(dialog.getState()).toMatchObject({ open: true, mode: 'insert', url: '', title: '' })
    dialog.setUrl(`  https://youtu.be/${ID}?t=42 `)
    dialog.setTitle('  Launch day  ')
    expect(dialog.apply()).toBe(true)
    expect(dialog.getState().open).toBe(false)
    expect(videos(editor)).toEqual([
      { provider: 'youtube', id: ID, title: 'Launch day', start: 42 },
    ])
  })

  it('stores an empty title as null', () => {
    const { editor, dialog } = setup()
    dialog.openDialog()
    dialog.setUrl('https://vimeo.com/76979871')
    expect(dialog.apply()).toBe(true)
    expect(videos(editor)[0]).toMatchObject({ provider: 'vimeo', title: null })
  })

  it('refuses a link no provider recognises, naming the accepted sites', () => {
    const { editor, dialog } = setup()
    dialog.openDialog()
    for (const link of [
      '',
      'https://example.com/watch?v=dQw4w9WgXcQ',
      'javascript:alert(1)',
      'https://old.example/42', // a provider that is no longer insertable
      `https://youtu.be/${ID}/../x`,
    ]) {
      dialog.setUrl(link)
      expect(dialog.apply(), link).toBe(false)
      expect(dialog.getState().error).toBe(
        'This link is not supported. Use a link from YouTube, Vimeo.',
      )
    }
    expect(dialog.getState().open).toBe(true)
    expect(videos(editor)).toEqual([])
    // Typing clears the error.
    dialog.setUrl('h')
    expect(dialog.getState().error).toBeNull()
  })

  it('uses the given messages', () => {
    const element = document.createElement('div')
    document.body.append(element)
    const editor = createEditor({
      extensions: [...basic(), advancedSchema(), video()],
      label: 'Text',
      element,
    })
    editors.push(editor)
    const dialog = createVideoDialog(editor, { messages: uz })
    dialogs.push(dialog)
    dialog.openDialog()
    dialog.setUrl('https://example.com')
    dialog.apply()
    expect(dialog.getState().error).toBe(
      'Bu havola qo‘llab-quvvatlanmaydi. Manbalar: YouTube, Vimeo.',
    )
    expect(dialog.getTriggerProps().attrs['aria-label']).toBe('Video')
  })

  it('edits the selected video: the title alone keeps provider, id and start', () => {
    const { editor, dialog } = setup(
      docOf(vid({ provider: 'youtube', id: ID, title: 'Old', start: 30 }), p()),
    )
    selectFirst(editor)
    expect(dialog.getState().videoSelected).toBe(true)
    expect(dialog.getTriggerProps().attrs['aria-label']).toBe('Edit video')
    dialog.openDialog()
    expect(dialog.getState()).toMatchObject({
      mode: 'edit',
      url: `https://www.youtube.com/watch?v=${ID}&t=30s`,
      title: 'Old',
    })
    dialog.setTitle('New')
    expect(dialog.apply()).toBe(true)
    expect(videos(editor)).toEqual([{ provider: 'youtube', id: ID, title: 'New', start: 30 }])
  })

  it('edits a video of a provider that is no longer insertable, while its link is unchanged', () => {
    const { editor, dialog } = setup(docOf(vid({ provider: 'old', id: '7' }), p()))
    selectFirst(editor)
    dialog.openDialog()
    expect(dialog.getState().url).toBe('https://old.example/embed/7')
    dialog.setTitle('Kept')
    expect(dialog.apply()).toBe(true)
    expect(videos(editor)).toEqual([{ provider: 'old', id: '7', title: 'Kept', start: null }])
    // A changed link must be one of the insertable providers.
    selectFirst(editor)
    dialog.openDialog()
    dialog.setUrl('https://old.example/8')
    expect(dialog.apply()).toBe(false)
  })

  it('replaces the selected video with another link', () => {
    const { editor, dialog } = setup(docOf(vid({ provider: 'youtube', id: ID, start: 30 }), p()))
    selectFirst(editor)
    dialog.openDialog()
    dialog.setUrl('https://vimeo.com/76979871')
    expect(dialog.apply()).toBe(true)
    expect(videos(editor)).toEqual([
      { provider: 'vimeo', id: '76979871', title: null, start: null },
    ])
  })

  it('inserts after an empty list item line, which must stay a paragraph', () => {
    const { editor, dialog } = setup(
      docOf({ type: 'bulletList', content: [{ type: 'listItem', content: [p()] }] }),
    )
    editor.pm.view?.dispatch(
      editor.pm.state.tr.setSelection(TextSelection.create(editor.pm.state.doc, 3)),
    )
    dialog.openDialog()
    dialog.setUrl(`https://youtu.be/${ID}`)
    expect(dialog.apply()).toBe(true)
    const item = editor.getJSON().content?.[0]?.content?.[0]
    expect(item?.content?.map((node) => node.type)).toEqual(['paragraph', 'video', 'paragraph'])
  })

  it('closes on Escape (document listener while open) and on Cancel, focusing the editor', () => {
    const { editor, dialog } = setup()
    dialog.openDialog()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(dialog.getState().open).toBe(false)
    expect(editor.pm.view?.hasFocus()).toBe(true)
    dialog.openDialog()
    const cancel = document.createElement('button')
    applyProps(cancel, dialog.getCancelProps())
    cancel.click()
    expect(dialog.getState().open).toBe(false)
  })

  it('wires ids and ARIA', () => {
    const { dialog } = setup()
    dialog.openDialog()
    const panel = dialog.getDialogProps().attrs
    expect(panel).toMatchObject({ role: 'dialog', 'aria-modal': 'true' })
    expect(panel['aria-labelledby']).toBe(dialog.getTitleProps().attrs.id)
    const url = dialog.getUrlInputProps().attrs
    expect(url['aria-describedby']).toBe(dialog.getUrlHintProps().attrs.id)
    expect(url['aria-invalid']).toBeUndefined()
    expect(dialog.getTitleInputProps().attrs['aria-describedby']).toBe(
      dialog.getTitleHintProps().attrs.id,
    )
    expect(dialog.getErrorProps().attrs.hidden).toBe(true)
    dialog.setUrl('nope')
    dialog.apply()
    const invalid = dialog.getUrlInputProps().attrs
    expect(invalid['aria-invalid']).toBe('true')
    expect(invalid['aria-describedby']).toBe('vid-error vid-url-hint')
    expect(dialog.getErrorProps().attrs).toMatchObject({ role: 'alert', hidden: false })
    expect(dialog.getTriggerProps().attrs['aria-expanded']).toBe('true')
  })

  it('keeps Tab inside the panel', () => {
    const { dialog } = setup()
    dialog.openDialog()
    const panel = document.createElement('div')
    const first = document.createElement('input')
    const last = document.createElement('button')
    panel.append(first, last)
    document.body.append(panel)
    applyProps(panel, dialog.getDialogProps())
    last.focus()
    last.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))
    expect(document.activeElement).toBe(first)
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }))
    expect(document.activeElement).toBe(last)
  })
})
