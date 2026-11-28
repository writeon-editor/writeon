import type { Editor } from '@mfsv-rte/core'
import { setLink, unsetLink } from '@mfsv-rte/core/commands'
import { type Messages, resolveMessages } from './messages'
import { ariaShortcut, displayShortcut, matchesShortcut } from './platform'
import type { ElementProps, UIEvent } from './props'

export interface LinkPopoverOptions {
  /** Shortcut that opens the popover from the editor. Default `Mod-k`; `false` turns it off. */
  shortcut?: string | false
  messages?: Partial<Messages>
  /** Prefix for element ids, needed when several editors share a page. Default: generated. */
  idPrefix?: string
  /** Set the native `title` tooltip on the trigger. Turn off when you use `createTooltip()`. Default true. */
  title?: boolean
}

export interface LinkPopoverState {
  readonly open: boolean
  /** Current value of the address field. */
  readonly href: string
  /** Validation message, or null. */
  readonly error: string | null
  /** Whether the cursor or selection is inside an existing link. */
  readonly isEditing: boolean
}

export interface LinkPopover {
  getState(): LinkPopoverState
  subscribe(listener: () => void): () => void
  openPopover(): void
  close(options?: { focusEditor?: boolean }): void
  setHref(href: string): void
  apply(): boolean
  remove(): void
  getTriggerProps(): ElementProps
  getFormProps(): ElementProps
  getInputProps(): ElementProps
  getRemoveProps(): ElementProps
  getErrorProps(): ElementProps
}

let counter = 0

/**
 * Behaviour and accessibility for adding and editing links: a trigger button,
 * a small non-modal form, validation through `setLink()` (unsafe URLs are
 * refused with a message), Escape to close, focus moved to the field on open
 * and back to the editor on close.
 */
export function createLinkPopover(editor: Editor, options: LinkPopoverOptions = {}): LinkPopover {
  const messages = resolveMessages(options.messages)
  const shortcut = options.shortcut === undefined ? 'Mod-k' : options.shortcut
  const prefix = options.idPrefix ?? `rte-link-${++counter}`
  const ids = { form: `${prefix}-form`, input: `${prefix}-input`, error: `${prefix}-error` }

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
        if (shortcut && typeof document !== 'undefined') {
          document.addEventListener('keydown', keyListener, true)
        }
        detach = () => {
          off()
          if (typeof document !== 'undefined')
            document.removeEventListener('keydown', keyListener, true)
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
