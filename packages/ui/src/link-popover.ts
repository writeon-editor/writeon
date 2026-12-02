import type { Editor } from '@writeon/core'
import { setLink, unsetLink } from '@writeon/core/commands'
import { type Messages, resolveMessages } from './messages'
import { ariaShortcut, displayShortcut, matchesShortcut } from './platform'
import type { ElementProps, UIEvent } from './props'

/** Options for `createLinkPopover()`. */
export interface LinkPopoverOptions {
  /** Shortcut that opens the popover from the editor. Default `Mod-k`; `false` turns it off. */
  shortcut?: string | false
  /** Overrides for the labels and the error message; English by default. */
  messages?: Partial<Messages>
  /** Prefix for element ids, needed when several editors share a page. Default: generated. */
  idPrefix?: string
  /** Set the native `title` tooltip on the trigger. Turn off when you use `createTooltip()`. Default true. */
  title?: boolean
}

/** Snapshot of a link popover. */
export interface LinkPopoverState {
  /** The form is open. */
  readonly open: boolean
  /** Current value of the address field. */
  readonly href: string
  /** Validation message, or null. */
  readonly error: string | null
  /** Whether the cursor or selection is inside an existing link. */
  readonly isEditing: boolean
}

/** Controller returned by `createLinkPopover()`. */
export interface LinkPopover {
  /** The current state; the same object until something changes. */
  getState(): LinkPopoverState
  /** Call `listener` on every state change; returns the unsubscribe function. */
  subscribe(listener: () => void): () => void
  /** Open the form, filled with the current link's address or `https://`, and focus the field. */
  openPopover(): void
  /** Close without applying. Focuses the editor unless `focusEditor` is false. */
  close(options?: { focusEditor?: boolean }): void
  /** Set the address field; clears the error. */
  setHref(href: string): void
  /**
   * Apply the address with `setLink()` and close. An empty address removes the link. Returns
   * false and sets `error` when the address is refused.
   */
  apply(): boolean
  /** Remove the link at the selection and close. */
  remove(): void
  /**
   * Props for the toolbar button: id, aria-label, title with the shortcut, aria-keyshortcuts,
   * aria-pressed (inside a link), aria-expanded, aria-controls. Click toggles the form.
   */
  getTriggerProps(): ElementProps
  /** Props for the form: role="group", aria-label. Submit calls `apply()`. */
  getFormProps(): ElementProps
  /** Props for the address input: aria-label, value, aria-invalid on error. Escape closes. */
  getInputProps(): ElementProps
  /** Props for the Remove button; hidden unless the selection is in a link. */
  getRemoveProps(): ElementProps
  /** Props for the error message: role="alert", hidden while there is no error. */
  getErrorProps(): ElementProps
}

let counter = 0

/**
 * Behaviour and accessibility for adding and editing links: a trigger button,
 * a small non-modal form, validation through `setLink()` (unsafe URLs are
 * refused with a message), Escape to close, focus moved to the field on open
 * and back to the editor on close. A press outside the form and its button
 * (the page, another toolbar button) closes it and leaves focus there.
 */
export function createLinkPopover(editor: Editor, options: LinkPopoverOptions = {}): LinkPopover {
  const messages = resolveMessages(options.messages)
  const shortcut = options.shortcut === undefined ? 'Mod-k' : options.shortcut
  const prefix = options.idPrefix ?? `writeon-link-${++counter}`
  const ids = {
    trigger: `${prefix}-trigger`,
    form: `${prefix}-form`,
    input: `${prefix}-input`,
    error: `${prefix}-error`,
  }

  let open = false
  let href = ''
  let error: string | null = null
  let state = snapshot()
  const listeners = new Set<() => void>()
  let detach: (() => void) | null = null

  function currentLink(): string | null {
    if (!editor.isActive('link')) return null
    const { state: pm } = editor.pm
    const { from, $from, empty } = pm.selection
    const marks = empty ? $from.marks() : (pm.doc.nodeAt(from)?.marks ?? $from.marks())
    const link = marks.find((m) => m.type.name === 'link')
    return link ? String(link.attrs.href) : null
  }

  function snapshot(): LinkPopoverState {
    return { open, href, error, isEditing: currentLink() !== null }
  }

  function emit(): void {
    const next = snapshot()
    if (sameLinkState(state, next)) return
    state = next
    for (const listener of [...listeners]) listener()
  }

  function focusSoon(id: string, attempts = 10): void {
    // The framework renders the form asynchronously (React may render after the
    // next frame), so retry for a few frames until the element exists.
    if (typeof requestAnimationFrame === 'undefined') return
    requestAnimationFrame(() => {
      const element = document.getElementById(id)
      if (element) element.focus()
      else if (attempts > 1) focusSoon(id, attempts - 1)
    })
  }

  function onDocumentKeydown(event: KeyboardEvent): void {
    if (!shortcut || !matchesShortcut(event, shortcut)) return
    const dom = editor.pm.view?.dom
    if (!dom || !(event.target instanceof Node) || !dom.contains(event.target)) return
    event.preventDefault()
    controller.openPopover()
  }

  // A press anywhere else (the page, another toolbar button) closes the form,
  // leaving focus where the press put it.
  function onPointerDown(event: Event): void {
    if (!open) return
    const target = event.target as Node | null
    const form = document.getElementById(ids.form)
    const trigger = document.getElementById(ids.trigger)
    if (target && (form?.contains(target) || trigger?.contains(target))) return
    controller.close({ focusEditor: false })
  }

  const controller: LinkPopover = {
    getState() {
      // Return the same object until something changes (React's useSyncExternalStore requires it).
      if (!detach) {
        const next = snapshot()
        if (!sameLinkState(state, next)) state = next
      }
      return state
    },
    subscribe(listener) {
      listeners.add(listener)
      if (!detach) {
        const off = editor.subscribe(emit)
        const keyListener = (event: Event): void => onDocumentKeydown(event as KeyboardEvent)
        if (typeof document !== 'undefined') {
          if (shortcut) document.addEventListener('keydown', keyListener, true)
          document.addEventListener('pointerdown', onPointerDown, true)
        }
        detach = () => {
          off()
          if (typeof document !== 'undefined') {
            document.removeEventListener('keydown', keyListener, true)
            document.removeEventListener('pointerdown', onPointerDown, true)
          }
        }
        emit()
      }
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0 && detach) {
          detach()
          detach = null
        }
      }
    },
    openPopover() {
      open = true
      href = currentLink() ?? 'https://'
      error = null
      emit()
      focusSoon(ids.input)
    },
    close(closeOptions) {
      if (!open) return
      open = false
      error = null
      emit()
      if (closeOptions?.focusEditor !== false) editor.focus()
    },
    setHref(value) {
      href = value
      if (error) error = null
      emit()
    },
    apply() {
      const value = href.trim()
      if (value === '' || value === 'https://') {
        controller.remove()
        return true
      }
      if (!editor.run(setLink({ href: value }))) {
        error = messages.linkInvalid
        emit()
        focusSoon(ids.input)
        return false
      }
      controller.close()
      return true
    },
    remove() {
      editor.run(unsetLink())
      controller.close()
    },
    getTriggerProps: () => ({
      attrs: {
        id: ids.trigger,
        type: 'button',
        'aria-label': messages.link,
        title:
          options.title === false
            ? undefined
            : shortcut
              ? `${messages.link} (${displayShortcut(shortcut)})`
              : messages.link,
        'aria-keyshortcuts': shortcut ? ariaShortcut(shortcut) : undefined,
        'aria-pressed': String(state.isEditing),
        'aria-expanded': String(state.open),
        'aria-controls': state.open ? ids.form : undefined,
        'data-state': state.open ? 'open' : 'closed',
      },
      on: {
        mousedown: (event) => event.preventDefault(),
        click: () => (state.open ? controller.close() : controller.openPopover()),
      },
    }),
    getFormProps: () => ({
      attrs: { id: ids.form, role: 'group', 'aria-label': messages.linkDialog },
      on: {
        submit: (event) => {
          event.preventDefault()
          controller.apply()
        },
      },
    }),
    getInputProps: () => ({
      attrs: {
        id: ids.input,
        // type="text": type="url" would block relative links such as /about.
        type: 'text',
        inputmode: 'url',
        autocomplete: 'off',
        spellcheck: false,
        'aria-label': messages.linkUrl,
        value: state.href,
        'aria-invalid': state.error ? 'true' : undefined,
        'aria-describedby': state.error ? ids.error : undefined,
      },
      on: {
        input: (event) => controller.setHref((event.target as HTMLInputElement).value),
        keydown: (event: UIEvent) => {
          if (event.key !== 'Escape') return
          event.preventDefault()
          controller.close()
        },
      },
    }),
    getRemoveProps: () => ({
      attrs: { type: 'button', hidden: !state.isEditing },
      on: { click: () => controller.remove() },
    }),
    getErrorProps: () => ({
      attrs: { id: ids.error, role: 'alert', hidden: !state.error },
      on: {},
    }),
  }
  return controller
}

function sameLinkState(a: LinkPopoverState, b: LinkPopoverState): boolean {
  return (
    a.open === b.open && a.href === b.href && a.error === b.error && a.isEditing === b.isEditing
  )
}
