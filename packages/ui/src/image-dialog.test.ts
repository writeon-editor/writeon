// @vitest-environment jsdom
import { advancedSchema } from '@mfsv-rte/advanced/schema'
import { createEditor, type DocJSON, type Editor, type NodeJSON } from '@mfsv-rte/core'
import { basic } from '@mfsv-rte/core/presets'
import { NodeSelection } from 'prosemirror-state'
import { afterEach, describe, expect, it } from 'vitest'
import { applyProps } from './dom'
import { createImageDialog, type ImageDialog } from './image-dialog'

const editors: Editor[] = []
const offs: (() => void)[] = []
afterEach(() => {
  for (const off of offs.splice(0)) off()
  for (const e of editors.splice(0)) e.destroy()
  document.body.innerHTML = ''
})

const p = (text?: string): NodeJSON =>
  text ? { type: 'paragraph', content: [{ type: 'text', text }] } : { type: 'paragraph' }
const img = (attrs: Record<string, unknown>): NodeJSON => ({
  type: 'image',
  attrs: { alt: null, title: null, width: null, height: null, ...attrs },
})
const docOf = (...content: NodeJSON[]): DocJSON => ({ type: 'doc', schemaVersion: 1, content })

function setup(
  content = docOf(p('ab')),
  withSchema = true,
): { editor: Editor; dialog: ImageDialog } {
  const element = document.createElement('div')
  document.body.append(element)
  const editor = createEditor({
    extensions: [...basic(), ...(withSchema ? [advancedSchema()] : [])],
    content,
    label: 'Text',
    element,
  })
  editors.push(editor)
  const dialog = createImageDialog(editor, { idPrefix: 'img' })
  offs.push(dialog.subscribe(() => {}))
  return { editor, dialog }
}

// Render the dialog's parts into real elements, re-applied on every change.
interface Rendered {
  panel: HTMLElement
  form: HTMLElement
  src: HTMLInputElement
  alt: HTMLInputElement
  decorative: HTMLInputElement
  cancel: HTMLElement
  submit: HTMLElement
}

function render(dialog: ImageDialog): Rendered {
  const panel = document.createElement('div')
  const form = document.createElement('form')
  const src = document.createElement('input')
  const alt = document.createElement('input')
  const decorative = document.createElement('input')
  const cancel = document.createElement('button')
  const submit = document.createElement('button')
  submit.type = 'submit'
  form.append(src, alt, decorative, cancel, submit)
  panel.append(form)
  document.body.append(panel)
  const apply = (): void => {
    applyProps(panel, dialog.getDialogProps())
    applyProps(form, dialog.getFormProps())
    applyProps(src, dialog.getSrcInputProps())
    applyProps(alt, dialog.getAltInputProps())
    applyProps(decorative, dialog.getDecorativeProps())
    applyProps(cancel, dialog.getCancelProps())
  }
  offs.push(dialog.subscribe(apply))
  apply()
  return { panel, form, src, alt, decorative, cancel, submit }
}

const key = (el: HTMLElement, k: string, shift = false): void => {
  el.dispatchEvent(
    new KeyboardEvent('keydown', { key: k, shiftKey: shift, bubbles: true, cancelable: true }),
  )
}

describe('createImageDialog', () => {
  it('is unavailable without advancedSchema()', () => {
    const { dialog } = setup(docOf(p('ab')), false)
    expect(dialog.getTriggerProps().attrs.disabled).toBe(true)
    dialog.openDialog()
    expect(dialog.getState().open).toBe(false)
  })

  it('requires alt text unless the image is decorative', () => {
    const { editor, dialog } = setup()
    dialog.openDialog()
    expect(dialog.getState()).toMatchObject({ open: true, mode: 'insert', src: 'https://' })
    dialog.setSrc('https://cdn.uz/a.png')
    expect(dialog.apply()).toBe(false)
    expect(dialog.getState()).toMatchObject({
      errorField: 'alt',
      error: expect.stringContaining('Describe'),
    })
    expect(dialog.getAltInputProps().attrs['aria-invalid']).toBe('true')
    expect(dialog.getAltInputProps().attrs['aria-describedby']).toBe('img-error img-hint')
    dialog.setAlt('  Company logo ')
    expect(dialog.apply()).toBe(true)
    expect(dialog.getState().open).toBe(false)
    expect(editor.getJSON().content).toContainEqual(
      img({ src: 'https://cdn.uz/a.png', alt: 'Company logo' }),
    )
  })

  it('stores alt="" for a decorative image and disables the alt field', () => {
    const { editor, dialog } = setup()
    dialog.openDialog()
    dialog.setSrc('/divider.png')
    dialog.setDecorative(true)
    expect(dialog.getAltInputProps().attrs.disabled).toBe(true)
    expect(dialog.apply()).toBe(true)
    expect(editor.getJSON().content).toContainEqual(img({ src: '/divider.png', alt: '' }))
  })

  it('refuses addresses the schema does not allow', () => {
    const { editor, dialog } = setup()
    dialog.openDialog()
    dialog.setAlt('x')
    for (const bad of ['javascript:alert(1)', 'data:image/svg+xml;base64,PHN2Zz4=', 'https://']) {
      dialog.setSrc(bad)
      expect(dialog.apply()).toBe(false)
      expect(dialog.getState().errorField).toBe('src')
    }
    expect(editor.getJSON().content).toEqual([p('ab')])
  })

  it('edits the selected image, keeping its other attributes', () => {
    const { editor, dialog } = setup(docOf(img({ src: '/a.png', width: 320, height: 120 })))
    const view = editor.pm.view
    view?.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, 0)))
    expect(dialog.getState().imageSelected).toBe(true)
    expect(dialog.getTriggerProps().attrs['aria-label']).toBe('Edit image')
    dialog.openDialog()
    expect(dialog.getState()).toMatchObject({
      mode: 'edit',
      src: '/a.png',
      alt: '',
      decorative: false,
    })
    dialog.setAlt('Sales chart')
    expect(dialog.apply()).toBe(true)
    expect(editor.getJSON().content).toEqual([
      img({ src: '/a.png', alt: 'Sales chart', width: 320, height: 120 }),
    ])
  })

  it('opens a decorative image as decorative', () => {
    const { editor, dialog } = setup(docOf(img({ src: '/a.png', alt: '' })))
    const view = editor.pm.view
    view?.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, 0)))
    dialog.openDialog()
    expect(dialog.getState().decorative).toBe(true)
  })

  it('is a labelled modal that traps Tab and closes on Escape', () => {
    const { dialog } = setup()
    dialog.openDialog()
    const { panel, src, submit, decorative } = render(dialog)
    expect(panel.getAttribute('role')).toBe('dialog')
    expect(panel.getAttribute('aria-modal')).toBe('true')
    expect(panel.getAttribute('aria-labelledby')).toBe('img-title')
    submit.focus()
    key(panel, 'Tab')
    expect(document.activeElement).toBe(src)
    key(panel, 'Tab', true)
    expect(document.activeElement).toBe(submit)
    // The checkbox follows state as a property.
    dialog.setDecorative(true)
    expect((decorative as HTMLInputElement).checked).toBe(true)
    key(panel, 'Escape')
    expect(dialog.getState().open).toBe(false)
  })

  it('closes on Escape before focus has moved in, without the editor seeing the key', () => {
    const { editor, dialog } = setup()
    dialog.openDialog()
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    editor.pm.view?.dom.dispatchEvent(event)
    expect(dialog.getState().open).toBe(false)
    expect(event.defaultPrevented).toBe(true)
    // Closed: the listener is gone, Escape reaches the editor again.
    const later = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    document.body.dispatchEvent(later)
    expect(later.defaultPrevented).toBe(false)
  })

  it('submits through the form', () => {
    const { editor, dialog } = setup()
    dialog.openDialog()
    const { form } = render(dialog)
    dialog.setSrc('/b.png')
    dialog.setAlt('B')
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    expect(editor.getJSON().content).toContainEqual(img({ src: '/b.png', alt: 'B' }))
  })
})
