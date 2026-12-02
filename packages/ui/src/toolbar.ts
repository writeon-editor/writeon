import type { Command, Editor } from '@writeon/core'
import { type Messages, resolveMessages } from './messages'
import { ariaShortcut, displayShortcut } from './platform'
import type { ElementProps, UIEvent } from './props'

/** One button in a toolbar. */
export interface ToolbarItem {
  /** Unique within the toolbar. */
  id: string
  /** Accessible name, also used in the tooltip. */
  label: string
  /** Factory for the command the button runs. */
  command: () => Command
  /** Makes the button a toggle with `aria-pressed`. */
  isActive?: (editor: Editor) => boolean
  /** ProseMirror-style shortcut, e.g. `Mod-b`. Announced via `aria-keyshortcuts`. */
  shortcut?: string
  /** Items with the same group sit together; render a separator where it changes. */
  group?: string
}

/** Options for `createToolbar()`. */
export interface ToolbarOptions {
  /** The buttons, in display order. */
  items: readonly ToolbarItem[]
  /** Accessible name of the toolbar. Default: `messages.toolbar` ("Formatting"). */
  label?: string
  /** Which arrow keys move between items, also set as `aria-orientation`. Default `'horizontal'`. */
  orientation?: 'horizontal' | 'vertical'
  /** Overrides for the default toolbar label; English by default. */
  messages?: Partial<Messages>
  /** Set the native `title` tooltip on items. Turn off when you use `createTooltip()`. Default true. */
  title?: boolean
}

/** Snapshot of a toolbar. */
export interface ToolbarState {
  /** Whether each toggle item (by id) is on. Only items with `isActive` have an entry. */
  readonly active: Readonly<Record<string, boolean>>
  /** Whether each item's command (by id) can run now (`editor.can()`). */
  readonly enabled: Readonly<Record<string, boolean>>
  /** The item that holds the toolbar's single Tab stop. */
  readonly focusId: string | null
}

/** Controller returned by `createToolbar()`. */
export interface Toolbar {
  /** The items passed in `options`. */
  readonly items: readonly ToolbarItem[]
  /** The current state; the same object until something changes. */
  getState(): ToolbarState
  /** Listen for state changes. The toolbar follows the editor only while someone listens. */
  subscribe(listener: () => void): () => void
  /**
   * Props for the toolbar element: role, aria-label, aria-orientation. Arrow keys, Home and End
   * move focus between enabled items.
   */
  getRootProps(): ElementProps
  /**
   * Props for an item's button: aria-label, title with the shortcut, aria-keyshortcuts,
   * aria-pressed and data-state for toggles, disabled, roving tabindex. Click runs the command
   * without taking focus from the editor. Throws for an unknown id.
   */
  getItemProps(id: string): ElementProps
  /**
   * Make an element that is not one of `items` (for example the link
   * popover's trigger) part of the toolbar's keyboard navigation. Its own
   * props are kept; the toolbar adds the roving tabindex and focus tracking.
   */
  getCustomItemProps(id: string, props: ElementProps): ElementProps
}

const ITEM_ATTR = 'data-rte-item'

/**
 * Behaviour and accessibility for a formatting toolbar (WAI-ARIA toolbar
 * pattern): one Tab stop, arrow keys between buttons, `aria-pressed` toggles,
 * `disabled` from `editor.can()`, platform-aware shortcut hints. Renders
 * nothing — spread the props on your own elements.
 */
export function createToolbar(editor: Editor, options: ToolbarOptions): Toolbar {
  const messages = resolveMessages(options.messages)
  const items = options.items
  const byId = new Map(items.map((item) => [item.id, item]))
  const orientation = options.orientation ?? 'horizontal'
  let preferredFocus: string | null = null
  const customIds = new Set<string>()
  // Item ids in the order the UI asked for their props, which is DOM order.
  // Until then, the built-in items' order.
  const order: string[] = []
  let refreshQueued = false
  let state = compute()
  const listeners = new Set<() => void>()
  let unsubscribeEditor: (() => void) | null = null

  function compute(): ToolbarState {
    const active: Record<string, boolean> = {}
    const enabled: Record<string, boolean> = {}
    for (const item of items) {
      if (item.isActive) active[item.id] = item.isActive(editor)
      enabled[item.id] = editor.can(item.command())
    }
    const focusable = (id: string | null): boolean =>
      id !== null && (enabled[id] === true || customIds.has(id))
    const candidates = [
      ...order,
      ...items.map((item) => item.id).filter((id) => !order.includes(id)),
    ]
    const focusId = focusable(preferredFocus)
      ? preferredFocus
      : (candidates.find((id) => focusable(id)) ?? null)
    return { active, enabled, focusId }
  }

  function refresh(): void {
    const next = compute()
    if (sameState(state, next)) return
    state = next
    for (const listener of [...listeners]) listener()
  }

  function moveFocus(event: UIEvent): void {
    const forward = orientation === 'horizontal' ? 'ArrowRight' : 'ArrowDown'
    const backward = orientation === 'horizontal' ? 'ArrowLeft' : 'ArrowUp'
    if (![forward, backward, 'Home', 'End'].includes(event.key ?? '')) return
    const root = event.currentTarget as HTMLElement | null
    if (!root) return
    // Keys pressed inside something else in the toolbar (an open menu) are not ours.
    if (!(event.target as HTMLElement | null)?.hasAttribute?.(ITEM_ATTR)) return
    // Every item in DOM order, built-in or custom, skipping disabled ones.
    const buttons = Array.from(root.querySelectorAll<HTMLElement>(`[${ITEM_ATTR}]`)).filter(
      (el) => !(el as HTMLButtonElement).disabled,
    )
    if (buttons.length === 0) return
    event.preventDefault()
    const current = buttons.findIndex((el) => el === (event.target as HTMLElement))
    let next = current
    if (event.key === forward) next = (current + 1) % buttons.length
    else if (event.key === backward) next = (current - 1 + buttons.length) % buttons.length
    else if (event.key === 'Home') next = 0
    else next = buttons.length - 1
    buttons[next]?.focus()
  }

  // The first render tells where custom items sit; the tab stop may move to
  // one of them, so recompute once that render is done.
  const see = (id: string): void => {
    if (order.includes(id)) return
    order.push(id)
    if (refreshQueued) return
    refreshQueued = true
    queueMicrotask(() => {
      refreshQueued = false
      // Nobody renders it any more, or the editor is gone: nothing to do.
      if (listeners.size === 0 || !unsubscribeEditor || editor.isDestroyed) return
      refresh()
    })
  }

  const setPreferred = (id: string): void => {
    if (preferredFocus === id) return
    preferredFocus = id
    refresh()
  }

  return {
    items,
    getState() {
      // Without listeners nothing keeps the state fresh; recompute on read.
      if (!unsubscribeEditor) {
        const next = compute()
        if (!sameState(state, next)) state = next
      }
      return state
    },
    subscribe(listener) {
      listeners.add(listener)
      if (!unsubscribeEditor) {
        unsubscribeEditor = editor.subscribe(refresh)
        refresh()
      }
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0 && unsubscribeEditor) {
          unsubscribeEditor()
          unsubscribeEditor = null
        }
      }
    },
    getRootProps: () => ({
      attrs: {
        role: 'toolbar',
        'aria-label': options.label ?? messages.toolbar,
        'aria-orientation': orientation,
      },
      on: { keydown: moveFocus },
    }),
    getItemProps(id) {
      const item = byId.get(id)
      if (!item) throw new Error(`[writeon] Unknown toolbar item "${id}".`)
      see(id)
      const isToggle = item.isActive !== undefined
      const pressed = state.active[id] === true
      const title =
        options.title === false
          ? undefined
          : item.shortcut
            ? `${item.label} (${displayShortcut(item.shortcut)})`
            : item.label
      return {
        attrs: {
          type: 'button',
          [ITEM_ATTR]: id,
          'aria-label': item.label,
          title,
          'aria-keyshortcuts': item.shortcut ? ariaShortcut(item.shortcut) : undefined,
          'aria-pressed': isToggle ? String(pressed) : undefined,
          'data-state': isToggle ? (pressed ? 'on' : 'off') : undefined,
          disabled: !state.enabled[id],
          tabindex: state.focusId === id ? 0 : -1,
        },
        on: {
          // Keep the editor's selection: a mouse press must not move focus to the button.
          mousedown: (event) => event.preventDefault(),
          click: () => {
            editor.run(item.command())
          },
          focus: () => setPreferred(id),
        },
      }
    },
    getCustomItemProps(id, props) {
      customIds.add(id)
      see(id)
      const ownFocus = props.on.focus
      return {
        attrs: {
          ...props.attrs,
          [ITEM_ATTR]: id,
          tabindex: state.focusId === id ? 0 : -1,
        },
        on: {
          ...props.on,
          focus: (event) => {
            ownFocus?.(event)
            setPreferred(id)
          },
        },
      }
    },
  }
}

function sameState(a: ToolbarState, b: ToolbarState): boolean {
  return (
    a.focusId === b.focusId && sameRecord(a.active, b.active) && sameRecord(a.enabled, b.enabled)
  )
}

function sameRecord(
  a: Readonly<Record<string, boolean>>,
  b: Readonly<Record<string, boolean>>,
): boolean {
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every((k) => a[k] === b[k])
}

/** Fill `{name}` placeholders in a message, e.g. `formatMessage(m.heading, { level: 2 })`. */
export function formatMessage(message: string, values: Record<string, string | number>): string {
  return message.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? `{${key}}`))
}

let warnedFormat = false

/** @deprecated Renamed to `formatMessage()`, which this calls. Removed in 1.0. */
export function format(message: string, values: Record<string, string | number>): string {
  if (!warnedFormat) {
    warnedFormat = true
    console.warn(
      '[writeon] format() from @writeon/ui is renamed to formatMessage(). format() is removed in 1.0.',
    )
  }
  return formatMessage(message, values)
}
