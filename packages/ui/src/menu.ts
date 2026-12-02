import type { Command, Editor, HeadingLevel } from '@writeon/core'
import { setHeading, setParagraph } from '@writeon/core/commands'
import { type Messages, resolveMessages } from './messages'
import type { ElementProps, UIEvent } from './props'
import { formatMessage } from './toolbar'

/** One entry in a menu. */
export interface MenuItem {
  /** Unique within the menu. */
  id: string
  /** Text shown for the item; also used for type-ahead. */
  label: string
  /** The command the item runs; also decides whether it is enabled (`editor.can()`). */
  command: () => Command
  /**
   * Makes the item a choice (`menuitemradio`); the checked item is the first
   * whose `isActive` returns true. Leave it out for actions (`menuitem`),
   * such as "Add row".
   */
  isActive?: (editor: Editor) => boolean
}

/** Options for `createMenu()`. */
export interface MenuOptions {
  /** The menu items, in display order. */
  items: readonly MenuItem[]
  /** Accessible name of the menu and its button. */
  label: string
  /** Prefix for element ids, needed when several menus share a page. Default: generated. */
  idPrefix?: string
}

/** Snapshot of a menu. */
export interface MenuState {
  /** The menu is open. */
  readonly open: boolean
  /** The checked item (e.g. the current block type), or null. */
  readonly selected: MenuItem | null
  /** Whether each item (by id) can run now. The checked item is always enabled. */
  readonly enabled: Readonly<Record<string, boolean>>
}

/** Controller returned by `createMenu()`. */
export interface Menu {
  /** The items passed in `options`. */
  readonly items: readonly MenuItem[]
  /** The current state; the same object until something changes. */
  getState(): MenuState
  /** Call `listener` on every state change; returns the unsubscribe function. */
  subscribe(listener: () => void): () => void
  /** Open and focus an enabled item: the checked one (default; else the first), the first or the last. */
  openMenu(focus?: 'selected' | 'first' | 'last'): void
  /** Close and move focus to the trigger (default), the editor, or nowhere. */
  close(options?: { focus?: 'editor' | 'trigger' | 'none' }): void
  /** Close, focus the editor and run the item's command. Ignored for a disabled or unknown item. */
  select(id: string): void
  /**
   * Props for the menu button: id, aria-label (menu label plus the checked item), aria-haspopup,
   * aria-expanded, aria-controls. Click toggles; ArrowDown, Enter and Space open the menu,
   * ArrowUp opens it on the last item.
   */
  getTriggerProps(): ElementProps
  /**
   * Props for the menu: role="menu", aria-labelledby. Arrow keys, Home and End move focus, letters
   * jump by label, Enter and Space choose, Escape closes to the trigger, Tab closes.
   */
  getMenuProps(): ElementProps
  /**
   * Props for an item: role `menuitemradio` with aria-checked for choices, `menuitem` for actions;
   * aria-disabled when it cannot run. Click selects it. Throws for an unknown id.
   */
  getItemProps(id: string): ElementProps
}

let counter = 0

/**
 * Behaviour and accessibility for a menu button (WAI-ARIA menu button
 * pattern): either one checked choice (`menuitemradio`, items with
 * `isActive`), such as the block type picker, or a list of actions
 * (`menuitem`), such as table commands. Renders nothing — spread the props
 * on your own elements.
 */
export function createMenu(editor: Editor, options: MenuOptions): Menu {
  const items = options.items
  const byId = new Map(items.map((item) => [item.id, item]))
  const prefix = options.idPrefix ?? `writeon-menu-${++counter}`
  const ids = { trigger: `${prefix}-trigger`, menu: `${prefix}-menu` }
  const itemId = (id: string): string => `${prefix}-item-${id}`

  let open = false
  let state = compute()
  const listeners = new Set<() => void>()
  let detach: (() => void) | null = null
  let typeahead = ''
  let typeaheadTimer: ReturnType<typeof setTimeout> | undefined

  function compute(): MenuState {
    const enabled: Record<string, boolean> = {}
    for (const item of items)
      enabled[item.id] = item.isActive?.(editor) === true || editor.can(item.command())
    return {
      open,
      selected: items.find((item) => item.isActive?.(editor) === true) ?? null,
      enabled,
    }
  }

  function same(a: MenuState, b: MenuState): boolean {
    return (
      a.open === b.open &&
      a.selected === b.selected &&
      items.every((item) => a.enabled[item.id] === b.enabled[item.id])
    )
  }

  function emit(): void {
    const next = compute()
    if (same(state, next)) return
    state = next
    for (const listener of [...listeners]) listener()
  }

  function focusSoon(id: string, attempts = 10): void {
    // Wait for the framework to render the menu (React may render after the next frame).
    if (typeof requestAnimationFrame === 'undefined') return
    requestAnimationFrame(() => {
      // Closed in the meantime: focus already went where close() sent it.
      if (!open) return
      const element = document.getElementById(id)
      if (element) element.focus()
      else if (attempts > 1) focusSoon(id, attempts - 1)
    })
  }

  function enabledItems(): MenuItem[] {
    return items.filter((item) => state.enabled[item.id])
  }

  function focusItem(item: MenuItem | undefined): void {
    if (item) document.getElementById(itemId(item.id))?.focus()
  }

  function onPointerDown(event: Event): void {
    const target = event.target as Node | null
    const menu = document.getElementById(ids.menu)
    const trigger = document.getElementById(ids.trigger)
    if (target && (menu?.contains(target) || trigger?.contains(target))) return
    controller.close({ focus: 'none' })
  }

  const controller: Menu = {
    items,
    getState() {
      if (!detach) {
        const next = compute()
        if (!same(state, next)) state = next
      }
      return state
    },
    subscribe(listener) {
      listeners.add(listener)
      if (!detach) {
        const off = editor.subscribe(emit)
        if (typeof document !== 'undefined')
          document.addEventListener('pointerdown', onPointerDown, true)
        detach = () => {
          off()
          if (typeof document !== 'undefined') {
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
    openMenu(focus = 'selected') {
      open = true
      emit()
      const list = enabledItems()
      const target =
        focus === 'last'
          ? list[list.length - 1]
          : focus === 'first'
            ? list[0]
            : (list.find((item) => item === state.selected) ?? list[0])
      if (target) focusSoon(itemId(target.id))
    },
    close(closeOptions) {
      if (!open) return
      open = false
      emit()
      const focus = closeOptions?.focus ?? 'trigger'
      if (focus === 'editor') editor.focus()
      else if (focus === 'trigger') document.getElementById(ids.trigger)?.focus()
    },
    select(id) {
      const item = byId.get(id)
      if (!item || !state.enabled[id]) return
      if (state.selected === item) {
        // Choosing the current value changes nothing.
        controller.close({ focus: 'editor' })
        return
      }
      // Close first so focus returns to the editor before the command changes the document.
      controller.close({ focus: 'editor' })
      editor.run(item.command())
    },
    getTriggerProps: () => ({
      attrs: {
        id: ids.trigger,
        type: 'button',
        'aria-label': `${options.label}: ${state.selected?.label ?? ''}`.replace(/: $/, ''),
        'aria-haspopup': 'menu',
        'aria-expanded': String(state.open),
        'aria-controls': state.open ? ids.menu : undefined,
        'data-state': state.open ? 'open' : 'closed',
      },
      on: {
        mousedown: (event) => event.preventDefault(),
        click: () => (state.open ? controller.close() : controller.openMenu()),
        keydown: (event: UIEvent) => {
          if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            controller.openMenu(event.key === 'ArrowDown' ? 'first' : 'selected')
          } else if (event.key === 'ArrowUp') {
            event.preventDefault()
            controller.openMenu('last')
          }
        },
      },
    }),
    getMenuProps: () => ({
      attrs: {
        id: ids.menu,
        role: 'menu',
        'aria-labelledby': ids.trigger,
        tabindex: -1,
      },
      on: {
        keydown: (event: UIEvent) => {
          const list = enabledItems()
          const current = list.findIndex(
            (item) => document.getElementById(itemId(item.id)) === (event.target as Node),
          )
          const key = event.key ?? ''
          if (key === 'ArrowDown') focusItem(list[(current + 1) % list.length])
          else if (key === 'ArrowUp') focusItem(list[(current - 1 + list.length) % list.length])
          else if (key === 'Home') focusItem(list[0])
          else if (key === 'End') focusItem(list[list.length - 1])
          else if (key === 'Escape') controller.close({ focus: 'trigger' })
          else if (key === 'Tab') {
            controller.close({ focus: 'none' })
            return // let Tab move focus as usual
          } else if (key === 'Enter' || key === ' ') {
            const item = list[current]
            if (item) controller.select(item.id)
          } else if (key.length === 1 && /\S/.test(key)) {
            // Type to jump to the next item starting with the typed letters.
            clearTimeout(typeaheadTimer)
            typeahead += key.toLowerCase()
            typeaheadTimer = setTimeout(() => {
              typeahead = ''
            }, 500)
            const ordered = [...list.slice(current + 1), ...list.slice(0, current + 1)]
            focusItem(ordered.find((item) => item.label.toLowerCase().startsWith(typeahead)))
          } else return
          event.preventDefault()
        },
      },
    }),
    getItemProps(id) {
      const item = byId.get(id)
      if (!item) throw new Error(`[writeon] Unknown menu item "${id}".`)
      const enabled = state.enabled[id] === true
      const choice = item.isActive !== undefined
      return {
        attrs: {
          id: itemId(id),
          role: choice ? 'menuitemradio' : 'menuitem',
          'aria-checked': choice ? String(state.selected === item) : undefined,
          'aria-disabled': enabled ? undefined : 'true',
          'data-state': choice ? (state.selected === item ? 'checked' : 'unchecked') : undefined,
          tabindex: -1,
        },
        on: {
          mousedown: (event) => event.preventDefault(),
          click: () => controller.select(id),
        },
      }
    },
  }
  return controller
}

/** Options for `basicBlockTypeItems()`. */
export interface BasicBlockTypeItemsOptions {
  /** Labels to override; English by default. */
  messages?: Partial<Messages>
  /** Heading levels to offer. Default `[1, 2, 3]`; match `basic({ heading: { levels } })`. */
  levels?: readonly HeadingLevel[]
}

/** "Normal text" plus one entry per heading level, for `createMenu()`. */
export function basicBlockTypeItems(options: BasicBlockTypeItemsOptions = {}): MenuItem[] {
  const m = resolveMessages(options.messages)
  const levels = options.levels ?? [1, 2, 3]
  return [
    {
      id: 'paragraph',
      label: m.paragraph,
      command: setParagraph,
      isActive: (editor) => editor.getSnapshot().block.type === 'paragraph',
    },
    ...levels.map(
      (level): MenuItem => ({
        id: `heading${level}`,
        label: formatMessage(m.heading, { level }),
        command: () => setHeading(level),
        isActive: (editor) => editor.isActive('heading', { level }),
      }),
    ),
  ]
}
