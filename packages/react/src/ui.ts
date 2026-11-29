import type { Editor } from '@mfsv-rte/core'
import {
  type BubbleMenuOptions,
  createBubbleMenu,
  createImageDialog,
  createLinkPopover,
  createMenu,
  createSuggestionMenu,
  createToolbar,
  createTooltip,
  type ElementProps,
  type ImageDialogOptions,
  type ImageDialogState,
  type LinkPopoverOptions,
  type LinkPopoverState,
  type MenuItem,
  type MenuOptions,
  type MenuState,
  type SuggestionMenuOptions,
  type SuggestionMenuState,
  type ToolbarItem,
  type ToolbarOptions,
  type ToolbarState,
  type TooltipOptions,
  type TooltipTriggerOptions,
  type VirtualReference,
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
  // React's onFocus/onBlur already bubble like focusin/focusout.
  focusin: 'onFocus',
  focusout: 'onBlur',
  submit: 'onSubmit',
  input: 'onChange',
  change: 'onChange',
  blur: 'onBlur',
  pointerenter: 'onPointerEnter',
  pointerleave: 'onPointerLeave',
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

/**
 * Combine React props from several hooks for one element, e.g. a toolbar
 * button with a tooltip. Later props win, except event handlers (`onX`):
 * handlers for the same event all run, in order.
 *
 * @example
 * ```tsx
 * <button {...mergeProps(toolbar.getItemProps('bold'), tooltip.getTriggerProps('bold'))} />
 * ```
 */
export function mergeProps(...all: ReactProps[]): ReactProps {
  const out: ReactProps = {}
  for (const props of all) {
    for (const [key, value] of Object.entries(props)) {
      const previous = out[key]
      if (/^on[A-Z]/.test(key) && typeof value === 'function' && typeof previous === 'function') {
        const first = previous as (...args: unknown[]) => void
        const second = value as (...args: unknown[]) => void
        out[key] = (...args: unknown[]) => {
          first(...args)
          second(...args)
        }
      } else {
        out[key] = value
      }
    }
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

export interface UseSuggestionMenuResult extends SuggestionMenuState {
  /** Where the trigger character is; give it to your positioning code. */
  readonly reference: VirtualReference
  select(id: string): void
  dismiss(): void
  getListboxProps(): ReactProps
  getOptionProps(id: string): ReactProps
  getStatusProps(): ReactProps
}

/**
 * An inline list opened by a typed character: slash commands (`/`) or
 * mentions (`@`). Focus stays in the editor; arrows, Enter/Tab and Escape
 * drive the list. Options are read once.
 */
export function useSuggestionMenu(
  editor: Editor,
  options: SuggestionMenuOptions,
): UseSuggestionMenuResult {
  const [menu] = useState(() => createSuggestionMenu(editor, options))
  const state = useSyncExternalStore(menu.subscribe, menu.getState, menu.getState)
  return {
    ...state,
    reference: menu.reference,
    select: (id) => menu.select(id),
    dismiss: () => menu.dismiss(),
    getListboxProps: () => toReactProps(menu.getListboxProps()),
    getOptionProps: (id) => toReactProps(menu.getOptionProps(id)),
    getStatusProps: () => toReactProps(menu.getStatusProps()),
  }
}

export interface UseBubbleMenuResult {
  readonly open: boolean
  /** Where the selection is; give it to your positioning code (e.g. Floating UI). */
  readonly reference: VirtualReference
  focusFirst(): void
  dismiss(): void
  getBubbleProps(): ReactProps
}

/**
 * A toolbar that appears next to selected text: shown for text selections in
 * a focused editor, reached with Alt-F10, left with Escape. Positioning is
 * yours: place the element at `reference`. Options are read once.
 */
export function useBubbleMenu(
  editor: Editor,
  options: BubbleMenuOptions = {},
): UseBubbleMenuResult {
  const [bubble] = useState(() => createBubbleMenu(editor, options))
  const state = useSyncExternalStore(bubble.subscribe, bubble.getState, bubble.getState)
  return {
    open: state.open,
    reference: bubble.reference,
    focusFirst: () => bubble.focusFirst(),
    dismiss: () => bubble.dismiss(),
    getBubbleProps: () => toReactProps(bubble.getBubbleProps()),
  }
}

export interface UseImageDialogResult extends ImageDialogState {
  openDialog(): void
  close(): void
  getTriggerProps(): ReactProps
  getDialogProps(): ReactProps
  getBackdropProps(): ReactProps
  getTitleProps(): ReactProps
  getFormProps(): ReactProps
  getSrcInputProps(): ReactProps
  getAltInputProps(): ReactProps
  getAltHintProps(): ReactProps
  getDecorativeProps(): ReactProps
  getErrorProps(): ReactProps
  getCancelProps(): ReactProps
}

/**
 * Add an image by address or edit the selected image's alt text, in an
 * accessible modal dialog (focus trap, Escape, alt required unless marked
 * decorative). Needs `advancedSchema()` in the editor. Options are read once.
 */
export function useImageDialog(
  editor: Editor,
  options: ImageDialogOptions = {},
): UseImageDialogResult {
  const [dialog] = useState(() => createImageDialog(editor, options))
  const state = useSyncExternalStore(dialog.subscribe, dialog.getState, dialog.getState)
  return {
    ...state,
    openDialog: dialog.openDialog,
    close: () => dialog.close(),
    getTriggerProps: () => toReactProps(dialog.getTriggerProps()),
    getDialogProps: () => toReactProps(dialog.getDialogProps()),
    getBackdropProps: () => toReactProps(dialog.getBackdropProps()),
    getTitleProps: () => toReactProps(dialog.getTitleProps()),
    getFormProps: () => toReactProps(dialog.getFormProps()),
    getSrcInputProps: () => toReactProps(dialog.getSrcInputProps()),
    getAltInputProps: () => toReactProps(dialog.getAltInputProps()),
    getAltHintProps: () => toReactProps(dialog.getAltHintProps()),
    getDecorativeProps: () => toReactProps(dialog.getDecorativeProps()),
    getErrorProps: () => toReactProps(dialog.getErrorProps()),
    getCancelProps: () => toReactProps(dialog.getCancelProps()),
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

export interface UseTooltipResult {
  /** Id of the trigger whose tooltip is visible, or null. */
  readonly activeId: string | null
  show(id: string): void
  hide(): void
  getTriggerProps(id: string, options?: TooltipTriggerOptions): ReactProps
  getTooltipProps(id: string): ReactProps
}

/**
 * Accessible tooltips (WCAG 1.4.13) for many triggers; one is visible at a
 * time. Combine trigger props with others using `mergeProps()`.
 */
export function useTooltip(options: TooltipOptions = {}): UseTooltipResult {
  const [tooltip] = useState(() => createTooltip(options))
  const state = useSyncExternalStore(tooltip.subscribe, tooltip.getState, tooltip.getState)
  return {
    activeId: state.activeId,
    show: tooltip.show,
    hide: tooltip.hide,
    getTriggerProps: (id, triggerOptions) =>
      toReactProps(tooltip.getTriggerProps(id, triggerOptions)),
    getTooltipProps: (id) => toReactProps(tooltip.getTooltipProps(id)),
  }
}
