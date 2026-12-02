import type { Command, Editor } from '@writeon/core'
import type { VirtualReference } from './bubble-menu'
import { type Messages, resolveMessages } from './messages'
import type { ElementProps } from './props'
import { formatMessage } from './toolbar'

/** One option in a suggestion menu. */
export interface SuggestionItem {
  /** Unique within the list. */
  id: string
  /** Text shown for the option; `filterSuggestions()` matches it. */
  label: string
  /** Extra line shown and announced with the option. */
  description?: string
  /** Extra words `filterSuggestions()` matches, e.g. `['h1', 'title']`. */
  keywords?: readonly string[]
  /** Runs after the typed trigger and query are removed, in the same undo step. */
  command: () => Command
}

/** Options for `createSuggestionMenu()`. */
export interface SuggestionMenuOptions {
  /** The character that opens the menu, e.g. `/` or `@`. */
  char: string
  /** The items for a query (what was typed after `char`). May be async. */
  items: (query: string) => readonly SuggestionItem[] | Promise<readonly SuggestionItem[]>
  /** Accessible name of the list, e.g. "Commands" or "People". */
  label: string
  /** Longest query that keeps the menu open. Default 50. */
  maxQueryLength?: number
  /** Overrides for the status text (`suggestionCount`); English by default. */
  messages?: Partial<Messages>
  /** Prefix for element ids. Default: generated. */
  idPrefix?: string
}

/** Snapshot of a suggestion menu. */
export interface SuggestionMenuState {
  /** A trigger match is active and there is at least one item. */
  readonly open: boolean
  /** What was typed after the trigger character. Empty while closed. */
  readonly query: string
  /** The items for the current query. Empty while closed. */
  readonly items: readonly SuggestionItem[]
  /** Id of the highlighted option, or null. */
  readonly activeId: string | null
  /** An async `items` call is still running. */
  readonly loading: boolean
  /** What the status region says, e.g. "3 suggestions". Empty while closed. */
  readonly status: string
}

/** Controller returned by `createSuggestionMenu()`. */
export interface SuggestionMenu {
  /** The current state; the same object until something changes. */
  getState(): SuggestionMenuState
  /** Call `listener` on every state change; returns the unsubscribe function. */
  subscribe(listener: () => void): () => void
  /** Where the trigger character is on screen; pass it to your positioning code. */
  readonly reference: VirtualReference
  /**
   * Remove the typed trigger and query, run the item's command in the same undo step, and
   * focus the editor. Does nothing for an unknown id or while closed.
   */
  select(id: string): void
  /** Close until the user types somewhere else. */
  dismiss(): void
  /** Props for the list: id, role="listbox", aria-label. Mousedown is prevented to keep focus in the editor. */
  getListboxProps(): ElementProps
  /** Props for an option: id, role="option", aria-selected, data-active when highlighted. Click chooses it. */
  getOptionProps(id: string): ElementProps
  /** A polite live region announcing how many options there are. */
  getStatusProps(): ElementProps
}

interface Match {
  from: number
  to: number
  query: string
}

let counter = 0

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Filter items by a query: label or keywords starting with (then
 * containing) it, case-insensitive. Use it in `items` for static lists.
 */
export function filterSuggestions(
  items: readonly SuggestionItem[],
  query: string,
  limit = 10,
): SuggestionItem[] {
  const q = query.trim().toLowerCase()
  if (q === '') return items.slice(0, limit)
  const words = (item: SuggestionItem): string[] => [
    item.label.toLowerCase(),
    ...(item.keywords ?? []).map((k) => k.toLowerCase()),
  ]
  const starts = items.filter((item) => words(item).some((w) => w.startsWith(q)))
  const contains = items.filter(
    (item) => !starts.includes(item) && words(item).some((w) => w.includes(q)),
  )
  return [...starts, ...contains].slice(0, limit)
}

/**
 * Behaviour and accessibility for an inline suggestion list opened by a
 * typed character: a slash command menu (`/`) or mentions (`@`). Focus stays
 * in the editor (combobox-style): ArrowUp/ArrowDown move the highlight,
 * Enter or Tab choose, Escape closes. The editor gets `aria-controls`,
 * `aria-activedescendant` and `aria-autocomplete="list"`, and a live region
 * announces the number of options. Renders and positions nothing.
 */
export function createSuggestionMenu(
  editor: Editor,
  options: SuggestionMenuOptions,
): SuggestionMenu {
  const messages = resolveMessages(options.messages)
  const prefix = options.idPrefix ?? `writeon-suggest-${++counter}`
  const listboxId = `${prefix}-listbox`
  const optionId = (id: string): string => `${prefix}-option-${id}`
  const maxLength = options.maxQueryLength ?? 50
  const pattern = new RegExp(
    `(?:^|\\s)${escapeRegExp(options.char)}([^\\s${escapeRegExp(options.char)}]{0,${maxLength}})$`,
  )

  let match: Match | null = null
  let items: readonly SuggestionItem[] = []
  let activeIndex = 0
  let loading = false
  let requested: string | null = null
  let sequence = 0
  let dismissedAt: number | null = null
  let state = snapshot()
  const listeners = new Set<() => void>()
  let detach: (() => void) | null = null

  function snapshot(): SuggestionMenuState {
    const open = match !== null && items.length > 0
    return {
      open,
      query: match?.query ?? '',
      items,
      activeId: open ? (items[activeIndex]?.id ?? null) : null,
      loading,
      status: open ? formatMessage(messages.suggestionCount, { count: items.length }) : '',
    }
  }

  function find(): Match | null {
    const snap = editor.getSnapshot()
    if (!snap.focused || !snap.editable) return null
    const { selection } = editor.pm.state
    if (!selection.empty) return null
    const $from = selection.$from
    if (!$from.parent.isTextblock || $from.parent.type.spec.code) return null
    if ($from.marks().some((mark) => mark.type.spec.code)) return null
    const start = Math.max(0, $from.parentOffset - maxLength - 2)
    const before = $from.parent.textBetween(start, $from.parentOffset, undefined, '￼')
    const found = pattern.exec(before)
    if (!found) return null
    const query = found[1] ?? ''
    return { from: $from.pos - query.length - options.char.length, to: $from.pos, query }
  }

  function load(query: string): void {
    if (requested === query) return
    requested = query
    const id = ++sequence
    const result = options.items(query)
    if (!isPromise(result)) {
      receive(id, result)
      return
    }
    loading = true
    result.then(
      (list) => receive(id, list),
      () => receive(id, []),
    )
  }

  function receive(id: number, list: readonly SuggestionItem[]): void {
    if (id !== sequence) return // a newer query answered first
    items = list
    activeIndex = 0
    loading = false
    publish()
  }

  function syncEditorAttributes(): void {
    const dom = editor.pm.view?.dom as HTMLElement | undefined
    if (!dom) return
    if (state.open) {
      dom.setAttribute('aria-controls', listboxId)
      dom.setAttribute('aria-autocomplete', 'list')
      if (state.activeId) dom.setAttribute('aria-activedescendant', optionId(state.activeId))
      else dom.removeAttribute('aria-activedescendant')
    } else if (dom.getAttribute('aria-controls') === listboxId) {
      dom.removeAttribute('aria-controls')
      dom.removeAttribute('aria-autocomplete')
      dom.removeAttribute('aria-activedescendant')
    }
  }

  function publish(): void {
    const next = snapshot()
    if (same(state, next)) return
    state = next
    syncEditorAttributes()
    syncKeys()
    for (const listener of [...listeners]) listener()
  }

  function update(): void {
    const next = find()
    if (next && dismissedAt === next.from) {
      match = null
    } else {
      if (!next || next.from !== dismissedAt) dismissedAt = null
      match = next
    }
    if (match) load(match.query)
    else {
      requested = null
      items = []
      loading = false
    }
    publish()
  }

  // While open, the editor must not see the keys that drive the list.
  let keysAttached = false
  function onKeydown(event: KeyboardEvent): void {
    const dom = editor.pm.view?.dom
    if (!state.open || !dom || !(event.target instanceof Node) || !dom.contains(event.target))
      return
    if (event.isComposing) return
    const count = items.length
    if (event.key === 'ArrowDown') activeIndex = (activeIndex + 1) % count
    else if (event.key === 'ArrowUp') activeIndex = (activeIndex - 1 + count) % count
    else if (event.key === 'Enter' || event.key === 'Tab') {
      const item = items[activeIndex]
      if (!item) return
      event.preventDefault()
      event.stopPropagation()
      controller.select(item.id)
      return
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      controller.dismiss()
      return
    } else return
    event.preventDefault()
    event.stopPropagation()
    publish()
  }
  function syncKeys(): void {
    if (typeof document === 'undefined' || keysAttached === state.open) return
    keysAttached = state.open
    if (state.open) document.addEventListener('keydown', onKeydown, true)
    else document.removeEventListener('keydown', onKeydown, true)
  }

  const reference: VirtualReference = {
    getBoundingClientRect() {
      const view = editor.pm.view
      const at = match?.from ?? editor.pm.state.selection.from
      if (!view)
        return { x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 } as DOMRect
      const c = view.coordsAtPos(at)
      return {
        x: c.left,
        y: c.top,
        left: c.left,
        top: c.top,
        right: c.left,
        bottom: c.bottom,
        width: 0,
        height: c.bottom - c.top,
      } as DOMRect
    },
    get contextElement(): Element {
      return (editor.pm.view?.dom as Element | undefined) ?? document.documentElement
    },
  }

  const controller: SuggestionMenu = {
    reference,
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
        detach = editor.subscribe(update)
        update()
      }
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0 && detach) {
          detach()
          detach = null
          match = null
          items = []
          publish()
        }
      }
    },
    select(id) {
      const item = items.find((candidate) => candidate.id === id)
      const range = match
      if (!item || !range) return
      const removeTrigger: Command = (pmState, dispatch) => {
        dispatch?.(pmState.tr.delete(range.from, range.to))
        return true
      }
      match = null
      items = []
      requested = null
      publish()
      editor.transaction((tx) => {
        tx.run(removeTrigger)
        tx.run(item.command())
      })
      editor.focus()
    },
    dismiss() {
      dismissedAt = match?.from ?? null
      match = null
      items = []
      requested = null
      publish()
    },
    getListboxProps: () => ({
      attrs: { id: listboxId, role: 'listbox', 'aria-label': options.label },
      on: {
        // Choosing with the mouse must not take focus from the editor.
        mousedown: (event) => event.preventDefault(),
      },
    }),
    getOptionProps(id) {
      return {
        attrs: {
          id: optionId(id),
          role: 'option',
          'aria-selected': String(state.activeId === id),
          'data-active': state.activeId === id ? '' : undefined,
        },
        on: {
          mousedown: (event) => event.preventDefault(),
          click: () => controller.select(id),
        },
      }
    },
    getStatusProps: () => ({
      attrs: {
        role: 'status',
        'aria-live': 'polite',
        'aria-atomic': 'true',
        'data-count': items.length,
      },
      on: {},
    }),
  }

  return controller
}

function same(a: SuggestionMenuState, b: SuggestionMenuState): boolean {
  return (
    a.open === b.open &&
    a.query === b.query &&
    a.items === b.items &&
    a.activeId === b.activeId &&
    a.loading === b.loading &&
    a.status === b.status
  )
}

function isPromise<T>(value: T | Promise<T>): value is Promise<T> {
  return typeof (value as { then?: unknown } | null)?.then === 'function'
}
