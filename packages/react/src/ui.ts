import type { Editor } from '@mfsv-rte/core'
import {
  createLinkPopover,
  createMenu,
  createToolbar,
  type ElementProps,
  type LinkPopoverOptions,
  type LinkPopoverState,
  type MenuItem,
  type MenuOptions,
  type MenuState,
  type ToolbarItem,
  type ToolbarOptions,
  type ToolbarState,
} from '@mfsv-rte/ui'
import { useState, useSyncExternalStore } from 'react'

/** React spelling of DOM attribute names that differ from HTML. */
const ATTR_NAMES: Record<string, string> = {
  tabindex: 'tabIndex',
  inputmode: 'inputMode',
  autocomplete: 'autoComplete',
  spellcheck: 'spellCheck',
  for: 'htmlFor',
  class: 'className',
}
/** React event prop names. `input` becomes onChange, which React fires on every keystroke. */
const EVENT_NAMES: Record<string, string> = {
  click: 'onClick',
  keydown: 'onKeyDown',
  mousedown: 'onMouseDown',
  focus: 'onFocus',
  submit: 'onSubmit',
  input: 'onChange',
}

export type ReactProps = Record<string, unknown>

/** Convert framework-neutral props from `@mfsv-rte/ui` to React props. */
export function toReactProps(props: ElementProps): ReactProps {
  const out: ReactProps = {}
  for (const [name, value] of Object.entries(props.attrs)) {
    if (value === undefined) continue
    out[ATTR_NAMES[name] ?? name] = value
  }
  for (const [name, handler] of Object.entries(props.on)) {
    if (handler) out[EVENT_NAMES[name] ?? name] = handler
  }
  return out
}

export interface UseToolbarResult {
  readonly items: readonly ToolbarItem[]
  readonly state: ToolbarState
  getRootProps(): ReactProps
  getItemProps(id: string): ReactProps
  /** Add your own element (e.g. the link trigger) to the toolbar's arrow-key navigation. */
  getCustomItemProps(id: string, props: ReactProps): ReactProps
}

/**
 * Accessible toolbar behaviour. Options are read once, like `useEditor()`.
 *
 * @example
 * ```tsx
 * const toolbar = useToolbar(editor, { items: basicToolbarItems() })
 * <div {...toolbar.getRootProps()}>
 *   {toolbar.items.map((item) => <button key={item.id} {...toolbar.getItemProps(item.id)}>…</button>)}
 * </div>
 * ```
 */
export function useToolbar(editor: Editor, options: ToolbarOptions): UseToolbarResult {
  const [toolbar] = useState(() => createToolbar(editor, options))
  const state = useSyncExternalStore(toolbar.subscribe, toolbar.getState, toolbar.getState)
  return {
    items: toolbar.items,
    state,
    getRootProps: () => toReactProps(toolbar.getRootProps()),
    getItemProps: (id) => toReactProps(toolbar.getItemProps(id)),
    getCustomItemProps: (id, props) => {
      const added = toReactProps(
        toolbar.getCustomItemProps(id, { attrs: { disabled: props.disabled === true }, on: {} }),
      )
      const own = props.onFocus as ((event: unknown) => void) | undefined
      const toolbarFocus = added.onFocus as (event: unknown) => void
      return {
        ...props,
        ...added,
        onFocus: (event: unknown) => {
          own?.(event)
          toolbarFocus(event)
        },
      }
    },
  }
}

export interface UseLinkPopoverResult extends LinkPopoverState {
  openPopover(): void
  close(): void
  getTriggerProps(): ReactProps
  getFormProps(): ReactProps
  getInputProps(): ReactProps
  getRemoveProps(): ReactProps
  getErrorProps(): ReactProps
}

/**
 * Link add/edit form behaviour: validation, Escape, focus handling and the
 * `Mod-k` shortcut (pass `shortcut: false` to turn it off). Options are read once.
 */
export function useLinkPopover(
  editor: Editor,
  options: LinkPopoverOptions = {},
): UseLinkPopoverResult {
  const [link] = useState(() => createLinkPopover(editor, options))
  const state = useSyncExternalStore(link.subscribe, link.getState, link.getState)
  return {
    ...state,
    openPopover: link.openPopover,
    close: () => link.close(),
    getTriggerProps: () => toReactProps(link.getTriggerProps()),
    getFormProps: () => toReactProps(link.getFormProps()),
    getInputProps: () => toReactProps(link.getInputProps()),
    getRemoveProps: () => toReactProps(link.getRemoveProps()),
    getErrorProps: () => toReactProps(link.getErrorProps()),
  }
}

export interface UseMenuResult extends MenuState {
  readonly items: readonly MenuItem[]
  openMenu(): void
  close(): void
  getTriggerProps(): ReactProps
  getMenuProps(): ReactProps
  getItemProps(id: string): ReactProps
}

/**
 * Menu button with one checked choice (e.g. the block type picker). Options are read once.
 *
 * @example
 * ```tsx
 * const blockType = useMenu(editor, { items: basicBlockTypeItems(), label: 'Text style' })
 * ```
 */
export function useMenu(editor: Editor, options: MenuOptions): UseMenuResult {
  const [menu] = useState(() => createMenu(editor, options))
  const state = useSyncExternalStore(menu.subscribe, menu.getState, menu.getState)
  return {
    ...state,
    items: menu.items,
    openMenu: () => menu.openMenu(),
    close: () => menu.close(),
    getTriggerProps: () => toReactProps(menu.getTriggerProps()),
    getMenuProps: () => toReactProps(menu.getMenuProps()),
    getItemProps: (id) => toReactProps(menu.getItemProps(id)),
  }
}
