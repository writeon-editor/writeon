import type { Editor } from '@writeon/core'
import type { Node as PMNode } from 'prosemirror-model'
import { type Messages, resolveMessages } from './messages'
import type { ElementProps, UIEvent } from './props'

/** Options for `createImageDialog()`. */
export interface ImageDialogOptions {
  /** Overrides for the trigger labels and error messages; English by default. */
  messages?: Partial<Messages>
  /** Prefix for element ids, needed when several editors share a page. Default: generated. */
  idPrefix?: string
}

/** Snapshot of an image dialog. */
export interface ImageDialogState {
  /** The dialog is open. */
  readonly open: boolean
  /** "insert" adds a new image by address; "edit" changes the selected image. */
  readonly mode: 'insert' | 'edit'
  /** Current value of the address field. */
  readonly src: string
  /** Current value of the alternative text field. */
  readonly alt: string
  /** Decorative images get `alt=""` and are skipped by screen readers. */
  readonly decorative: boolean
  /** Validation message, or null. */
  readonly error: string | null
  /** Which field the error belongs to. */
  readonly errorField: 'src' | 'alt' | null
  /** Whether the editor can hold images at all (has `advancedSchema()`). */
  readonly available: boolean
  /** Whether an image is selected, so the trigger opens in "edit" mode. */
  readonly imageSelected: boolean
}

/** Controller returned by `createImageDialog()`. */
export interface ImageDialog {
  /** The current state; the same object until something changes. */
  getState(): ImageDialogState
  /** Call `listener` on every state change; returns the unsubscribe function. */
  subscribe(listener: () => void): () => void
  /** Open for the selected image (edit) or a new one (insert). */
  openDialog(): void
  /** Close without applying and focus the editor. Does nothing while closed. */
  close(): void
  /** Set the address field; clears an address error. */
  setSrc(src: string): void
  /** Set the alternative text field; clears an alt text error. */
  setAlt(alt: string): void
  /** Mark the image as decorative (stored with `alt=""`); turning it on clears an alt text error. */
  setDecorative(decorative: boolean): void
  /** Validate and apply. Returns false and sets `error` when something is missing or refused. */
  apply(): boolean
  /**
   * Props for the toolbar button: aria-label (add or edit image), aria-haspopup, aria-expanded,
   * data-state; disabled without image support. Click opens the dialog; mousedown is prevented
   * to keep the selection.
   */
  getTriggerProps(): ElementProps
  /** The modal panel. Traps Tab inside and closes on Escape. */
  getDialogProps(): ElementProps
  /** An optional full-screen layer behind the panel; a press on it closes the dialog. */
  getBackdropProps(): ElementProps
  /** Props for the dialog title: the id the dialog's aria-labelledby points to. */
  getTitleProps(): ElementProps
  /** Props for the form: submit calls `apply()` instead of submitting the page. */
  getFormProps(): ElementProps
  /** Props for the address input: id, value, inputmode="url"; aria-invalid and aria-describedby on error. */
  getSrcInputProps(): ElementProps
  /**
   * Props for the alternative text input: id, value, aria-required, aria-describedby (hint, and
   * error when invalid). Disabled and empty while the image is marked decorative.
   */
  getAltInputProps(): ElementProps
  /** Props for the hint text the alt input's aria-describedby points to. */
  getAltHintProps(): ElementProps
  /** Props for the "decorative image" checkbox. */
  getDecorativeProps(): ElementProps
  /** Props for the error message: role="alert", hidden while there is no error. */
  getErrorProps(): ElementProps
  /** Props for the Cancel button, which closes the dialog. */
  getCancelProps(): ElementProps
}

let counter = 0

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function selectedImage(editor: Editor): { node: PMNode; pos: number } | null {
  // A NodeSelection carries the selected node (checked by shape, so this
  // package does not bundle prosemirror-state).
  const selection = editor.pm.state.selection as { node?: PMNode; from: number }
  return selection.node?.type.name === 'image'
    ? { node: selection.node, pos: selection.from }
    : null
}

/**
 * Behaviour and accessibility for adding an image by address and editing
 * its text alternative (WAI-ARIA modal dialog pattern): focus moves into the
 * dialog and stays there (Tab cycles), Escape or Cancel closes it, focus
 * returns to the editor. Alt text is required unless the image is marked
 * decorative, which stores `alt=""` on purpose. Needs `advancedSchema()` in
 * the editor; the image's `src` is checked by the schema.
 */
export function createImageDialog(editor: Editor, options: ImageDialogOptions = {}): ImageDialog {
  const messages = resolveMessages(options.messages)
  const prefix = options.idPrefix ?? `writeon-image-${++counter}`
  const ids = {
    dialog: `${prefix}-dialog`,
    title: `${prefix}-title`,
    src: `${prefix}-src`,
    alt: `${prefix}-alt`,
    hint: `${prefix}-hint`,
    error: `${prefix}-error`,
  }

  let open = false
  let mode: ImageDialogState['mode'] = 'insert'
  let src = ''
  let alt = ''
  let decorative = false
  let error: string | null = null
  let errorField: ImageDialogState['errorField'] = null
  let state = snapshot()
  const listeners = new Set<() => void>()
  let detach: (() => void) | null = null

  function snapshot(): ImageDialogState {
    return {
      open,
      mode,
      src,
      alt,
      decorative,
      error,
      errorField,
      available: editor.pm.schema.nodes.image !== undefined,
      imageSelected: selectedImage(editor) !== null,
    }
  }

  function emit(): void {
    const next = snapshot()
    if (same(state, next)) return
    state = next
    syncEscape()
    for (const listener of [...listeners]) listener()
  }

  // Escape closes the dialog even before focus has moved into it. Capture
  // phase: while the modal is open, the editor behind it must not act on the key.
  let escapeAttached = false
  function onDocumentKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape') return
    event.preventDefault()
    event.stopPropagation()
    controller.close()
  }
  function syncEscape(): void {
    if (typeof document === 'undefined' || escapeAttached === open) return
    escapeAttached = open
    if (open) document.addEventListener('keydown', onDocumentKeydown, true)
    else document.removeEventListener('keydown', onDocumentKeydown, true)
  }

  function focusSoon(id: string, attempts = 10): void {
    if (typeof requestAnimationFrame === 'undefined') return
    requestAnimationFrame(() => {
      const element = document.getElementById(id)
      if (element) element.focus()
      else if (attempts > 1) focusSoon(id, attempts - 1)
    })
  }

  function fail(field: 'src' | 'alt', message: string): false {
    error = message
    errorField = field
    emit()
    focusSoon(field === 'src' ? ids.src : ids.alt)
    return false
  }

  const controller: ImageDialog = {
    getState() {
      if (!detach) {
        const next = snapshot()
        if (!same(state, next)) state = next
      }
      return state
    },
    subscribe(listener) {
      listeners.add(listener)
      if (!detach) {
        detach = editor.subscribe(emit)
        emit()
      }
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0 && detach) {
          detach()
          detach = null
          // Nobody renders the dialog any more (unmounted): drop the document listener.
          if (escapeAttached && typeof document !== 'undefined') {
            document.removeEventListener('keydown', onDocumentKeydown, true)
            escapeAttached = false
          }
        }
      }
    },
    openDialog() {
      if (!snapshot().available) return
      const image = selectedImage(editor)
      mode = image ? 'edit' : 'insert'
      src = image ? String(image.node.attrs.src) : 'https://'
      const current = image?.node.attrs.alt as string | null | undefined
      decorative = current === ''
      alt = current ?? ''
      error = null
      errorField = null
      open = true
      emit()
      // Editing an image is about its description; adding one starts with the address.
      focusSoon(mode === 'edit' ? ids.alt : ids.src)
    },
    close() {
      if (!open) return
      open = false
      error = null
      errorField = null
      emit()
      editor.focus()
    },
    setSrc(value) {
      src = value
      if (errorField === 'src') {
        error = null
        errorField = null
      }
      emit()
    },
    setAlt(value) {
      alt = value
      if (errorField === 'alt') {
        error = null
        errorField = null
      }
      emit()
    },
    setDecorative(value) {
      decorative = value
      if (value && errorField === 'alt') {
        error = null
        errorField = null
      }
      emit()
    },
    apply() {
      const type = editor.pm.schema.nodes.image
      if (!type) return false
      const address = src.trim()
      const text = alt.trim()
      if (address === '' || address === 'https://') return fail('src', messages.imageInvalid)
      if (!decorative && text === '') return fail('alt', messages.imageAltRequired)
      const altValue = decorative ? '' : text
      const image = mode === 'edit' ? selectedImage(editor) : null
      let node: PMNode
      try {
        node = type.create({
          ...(image?.node.attrs ?? { title: null, width: null, height: null }),
          src: address,
          alt: altValue,
        })
        node.check() // the schema decides which addresses are safe
      } catch {
        return fail('src', messages.imageInvalid)
      }
      const ok = editor.run((pmState, dispatch) => {
        const tr = image
          ? pmState.tr.setNodeMarkup(image.pos, undefined, node.attrs)
          : pmState.tr.replaceSelectionWith(node).scrollIntoView()
        dispatch?.(tr)
        return true
      })
      if (!ok) return fail('src', messages.imageInvalid)
      controller.close()
      return true
    },
    getTriggerProps: () => ({
      attrs: {
        type: 'button',
        'aria-label': state.imageSelected ? messages.imageEdit : messages.image,
        'aria-haspopup': 'dialog',
        'aria-expanded': String(state.open),
        disabled: !state.available,
        'data-state': state.open ? 'open' : 'closed',
      },
      on: {
        // Keep the editor's selection (it says which image to edit).
        mousedown: (event) => event.preventDefault(),
        click: () => controller.openDialog(),
      },
    }),
    getDialogProps: () => ({
      attrs: {
        id: ids.dialog,
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': ids.title,
      },
      on: {
        keydown: (event: UIEvent) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            controller.close()
            return
          }
          if (event.key !== 'Tab') return
          // Keep focus inside the dialog.
          const root = event.currentTarget as HTMLElement | null
          const focusable = Array.from(root?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter(
            (element) => !element.hidden && element.getAttribute('aria-hidden') !== 'true',
          )
          if (focusable.length === 0) return
          const first = focusable[0] as HTMLElement
          const last = focusable[focusable.length - 1] as HTMLElement
          const active = root?.ownerDocument.activeElement
          if (event.shiftKey && (active === first || !root?.contains(active ?? null))) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && active === last) {
            event.preventDefault()
            first.focus()
          }
        },
      },
    }),
    getBackdropProps: () => ({
      attrs: { 'aria-hidden': 'true' },
      on: { mousedown: () => controller.close() },
    }),
    getTitleProps: () => ({ attrs: { id: ids.title }, on: {} }),
    getFormProps: () => ({
      attrs: {},
      on: {
        submit: (event) => {
          event.preventDefault()
          controller.apply()
        },
      },
    }),
    getSrcInputProps: () => ({
      attrs: {
        id: ids.src,
        type: 'text',
        inputmode: 'url',
        autocomplete: 'off',
        spellcheck: false,
        value: state.src,
        'aria-invalid': state.errorField === 'src' ? 'true' : undefined,
        'aria-describedby': state.errorField === 'src' ? ids.error : undefined,
      },
      on: { input: (event) => controller.setSrc((event.target as HTMLInputElement).value) },
    }),
    getAltInputProps: () => ({
      attrs: {
        id: ids.alt,
        type: 'text',
        value: state.decorative ? '' : state.alt,
        disabled: state.decorative,
        'aria-required': state.decorative ? undefined : 'true',
        'aria-invalid': state.errorField === 'alt' ? 'true' : undefined,
        'aria-describedby': state.errorField === 'alt' ? `${ids.error} ${ids.hint}` : ids.hint,
      },
      on: { input: (event) => controller.setAlt((event.target as HTMLInputElement).value) },
    }),
    getAltHintProps: () => ({ attrs: { id: ids.hint }, on: {} }),
    getDecorativeProps: () => ({
      attrs: { type: 'checkbox', checked: state.decorative },
      on: {
        change: (event) => controller.setDecorative((event.target as HTMLInputElement).checked),
      },
    }),
    getErrorProps: () => ({
      attrs: { id: ids.error, role: 'alert', hidden: !state.error },
      on: {},
    }),
    getCancelProps: () => ({
      attrs: { type: 'button' },
      on: { click: () => controller.close() },
    }),
  }
  return controller
}

function same(a: ImageDialogState, b: ImageDialogState): boolean {
  return (
    a.open === b.open &&
    a.mode === b.mode &&
    a.src === b.src &&
    a.alt === b.alt &&
    a.decorative === b.decorative &&
    a.error === b.error &&
    a.errorField === b.errorField &&
    a.available === b.available &&
    a.imageSelected === b.imageSelected
  )
}
