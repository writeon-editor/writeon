import type { Editor } from '@writeon/core'
import {
  type BubbleMenuOptions,
  createBubbleMenu,
  createImageDialog,
  createLinkPopover,
  createMenu,
  createSuggestionMenu,
  createToolbar,
  createTooltip,
  createVideoDialog,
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
  type VideoDialogOptions,
  type VideoDialogState,
  type VirtualReference,
} from '@writeon/ui'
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

/** Props to spread on a React element, with React names (`tabIndex`, `onKeyDown`). */
export type ReactProps = Record<string, unknown>

/** Convert framework-neutral props from `@writeon/ui` to React props. */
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

/** Returned by `useToolbar()`: the controller state as fields, plus the items and prop getters. */
export interface UseToolbarResult extends ToolbarState {
  /** The items passed in `options`. */
  readonly items: readonly ToolbarItem[]
  /**
   * Props for the toolbar element: role, aria-label, aria-orientation. Arrow keys, Home and End
   * move focus between enabled items.
   */
  getRootProps(): ReactProps
  /**
   * Props for an item's button: aria-label, title with the shortcut, aria-keyshortcuts,
   * aria-pressed and data-state for toggles, disabled, roving tabindex. Click runs the command
   * without taking focus from the editor. Throws for an unknown id.
   */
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
    ...state,
    items: toolbar.items,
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

/** Returned by `useSuggestionMenu()`: the controller state as fields, plus actions and prop getters. */
export interface UseSuggestionMenuResult extends SuggestionMenuState {
  /** Where the trigger character is; give it to your positioning code. */
  readonly reference: VirtualReference
  /**
   * Remove the typed trigger and query, run the item's command in the same undo step, and
   * focus the editor. Does nothing for an unknown id or while closed.
   */
  select(id: string): void
  /** Close until the user types somewhere else. */
  dismiss(): void
  /** Props for the list: id, role="listbox", aria-label. Mousedown is prevented to keep focus in the editor. */
  getListboxProps(): ReactProps
  /** Props for an option: id, role="option", aria-selected, data-active when highlighted. Click chooses it. */
  getOptionProps(id: string): ReactProps
  /** A polite live region announcing how many options there are. */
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

/** Returned by `useBubbleMenu()`. */
export interface UseBubbleMenuResult {
  /** The bubble should be shown. */
  readonly open: boolean
  /** Where the selection is; give it to your positioning code (e.g. Floating UI). */
  readonly reference: VirtualReference
  /** Move focus to the first control in the bubble (what the focus shortcut does). */
  focusFirst(): void
  /** Hide until the selection changes; focus goes back to the editor. */
  dismiss(): void
  /**
   * Props for the bubble element: id and data-state (`open` or `closed`). Escape
   * dismisses it, and mousedown outside form fields is prevented to keep the selection.
   */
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

/** Returned by `useImageDialog()`: the controller state as fields, plus actions and prop getters. */
export interface UseImageDialogResult extends ImageDialogState {
  /** Open for the selected image (edit) or a new one (insert). */
  openDialog(): void
  /** Close without applying and focus the editor. Does nothing while closed. */
  close(): void
  /**
   * Props for the toolbar button: aria-label (add or edit image), aria-haspopup, aria-expanded,
   * data-state; disabled without image support. Click opens the dialog; mousedown is prevented
   * to keep the selection.
   */
  getTriggerProps(): ReactProps
  /** The modal panel. Traps Tab inside and closes on Escape. */
  getDialogProps(): ReactProps
  /** An optional full-screen layer behind the panel; a press on it closes the dialog. */
  getBackdropProps(): ReactProps
  /** Props for the dialog title: the id the dialog's aria-labelledby points to. */
  getTitleProps(): ReactProps
  /** Props for the form: submit validates and applies instead of submitting the page. */
  getFormProps(): ReactProps
  /** Props for the address input: id, value, inputmode="url"; aria-invalid and aria-describedby on error. */
  getSrcInputProps(): ReactProps
  /**
   * Props for the alternative text input: id, value, aria-required, aria-describedby (hint, and
   * error when invalid). Disabled and empty while the image is marked decorative.
   */
  getAltInputProps(): ReactProps
  /** Props for the hint text the alt input's aria-describedby points to. */
  getAltHintProps(): ReactProps
  /** Props for the "decorative image" checkbox. */
  getDecorativeProps(): ReactProps
  /** Props for the error message: role="alert", hidden while there is no error. */
  getErrorProps(): ReactProps
  /** Props for the Cancel button, which closes the dialog. */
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

/** Returned by `useVideoDialog()`: the controller state as fields, plus actions and prop getters. */
export interface UseVideoDialogResult extends VideoDialogState {
  /** Open for the selected video (edit) or a new one (insert). */
  openDialog(): void
  /** Close without applying and focus the editor. Does nothing while closed. */
  close(): void
  /**
   * Props for the toolbar button: aria-label (add or edit video), aria-haspopup, aria-expanded,
   * data-state; disabled without `video()`. Click opens the dialog; mousedown is prevented to
   * keep the selection.
   */
  getTriggerProps(): ReactProps
  /** The modal panel. Traps Tab inside and closes on Escape. */
  getDialogProps(): ReactProps
  /** An optional full-screen layer behind the panel; a press on it closes the dialog. */
  getBackdropProps(): ReactProps
  /** Props for the dialog's heading (not the video title): the id aria-labelledby points to. */
  getTitleProps(): ReactProps
  /** Props for the form: submit validates and applies instead of submitting the page. */
  getFormProps(): ReactProps
  /** Props for the link input: id, value, inputmode="url", aria-describedby (hint, and error when invalid). */
  getUrlInputProps(): ReactProps
  /** Props for the hint under the link input (the accepted sites). */
  getUrlHintProps(): ReactProps
  /** Props for the video title input: id, value, maxlength, aria-describedby (its hint). */
  getTitleInputProps(): ReactProps
  /** Props for the hint under the title input. */
  getTitleHintProps(): ReactProps
  /** Props for the error message: role="alert", hidden while there is no error. */
  getErrorProps(): ReactProps
  /** Props for the Cancel button, which closes the dialog. */
  getCancelProps(): ReactProps
}

/**
 * Add a video from a link (YouTube, Vimeo or your own providers) or edit the
 * selected video, in an accessible modal dialog (focus trap, Escape). Needs
 * `video()` from `@writeon/advanced/video` in the editor. Options are read once.
 */
export function useVideoDialog(
  editor: Editor,
  options: VideoDialogOptions = {},
): UseVideoDialogResult {
  const [dialog] = useState(() => createVideoDialog(editor, options))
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
    getUrlInputProps: () => toReactProps(dialog.getUrlInputProps()),
    getUrlHintProps: () => toReactProps(dialog.getUrlHintProps()),
    getTitleInputProps: () => toReactProps(dialog.getTitleInputProps()),
    getTitleHintProps: () => toReactProps(dialog.getTitleHintProps()),
    getErrorProps: () => toReactProps(dialog.getErrorProps()),
    getCancelProps: () => toReactProps(dialog.getCancelProps()),
  }
}

/** Returned by `useLinkPopover()`: the controller state as fields, plus actions and prop getters. */
export interface UseLinkPopoverResult extends LinkPopoverState {
  /** Open the form, filled with the current link's address or `https://`, and focus the field. */
  openPopover(): void
  /** Close without applying. Focuses the editor unless `focusEditor` is false. */
  close(options?: { focusEditor?: boolean }): void
  /**
   * Props for the toolbar button: id, aria-label, title with the shortcut, aria-keyshortcuts,
   * aria-pressed (inside a link), aria-expanded, aria-controls. Click toggles the form.
   */
  getTriggerProps(): ReactProps
  /** Props for the form: role="group", aria-label. Submit applies the address. */
  getFormProps(): ReactProps
  /** Props for the address input: aria-label, value, aria-invalid on error. Escape closes. */
  getInputProps(): ReactProps
  /** Props for the Remove button; hidden unless the selection is in a link. */
  getRemoveProps(): ReactProps
  /** Props for the error message: role="alert", hidden while there is no error. */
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
    close: (closeOptions) => link.close(closeOptions),
    getTriggerProps: () => toReactProps(link.getTriggerProps()),
    getFormProps: () => toReactProps(link.getFormProps()),
    getInputProps: () => toReactProps(link.getInputProps()),
    getRemoveProps: () => toReactProps(link.getRemoveProps()),
    getErrorProps: () => toReactProps(link.getErrorProps()),
  }
}

/** Returned by `useMenu()`: the controller state as fields, plus actions and prop getters. */
export interface UseMenuResult extends MenuState {
  /** The items passed in `options`. */
  readonly items: readonly MenuItem[]
  /** Open and focus an enabled item: the checked one (default; else the first), the first or the last. */
  openMenu(focus?: 'selected' | 'first' | 'last'): void
  /** Close and move focus to the trigger (default), the editor, or nowhere. */
  close(options?: { focus?: 'editor' | 'trigger' | 'none' }): void
  /**
   * Props for the menu button: id, aria-label (menu label plus the checked item), aria-haspopup,
   * aria-expanded, aria-controls. Click toggles; ArrowDown, Enter and Space open the menu,
   * ArrowUp opens it on the last item.
   */
  getTriggerProps(): ReactProps
  /**
   * Props for the menu: role="menu", aria-labelledby. Arrow keys, Home and End move focus, letters
   * jump by label, Enter and Space choose, Escape closes to the trigger, Tab closes.
   */
  getMenuProps(): ReactProps
  /**
   * Props for an item: role `menuitemradio` with aria-checked for choices, `menuitem` for actions;
   * aria-disabled when it cannot run. Click selects it. Throws for an unknown id.
   */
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
    openMenu: (focus) => menu.openMenu(focus),
    close: (closeOptions) => menu.close(closeOptions),
    getTriggerProps: () => toReactProps(menu.getTriggerProps()),
    getMenuProps: () => toReactProps(menu.getMenuProps()),
    getItemProps: (id) => toReactProps(menu.getItemProps(id)),
  }
}

/** Returned by `useTooltip()`. */
export interface UseTooltipResult {
  /** Id of the trigger whose tooltip is visible, or null. */
  readonly activeId: string | null
  /** Show the tooltip for `id` at once, without the delay. */
  show(id: string): void
  /** Hide the visible tooltip at once. */
  hide(): void
  /**
   * Props for a trigger: shows its tooltip on hover (not touch) and focus after the delay, hides
   * on pointer leave, blur and mousedown. Adds aria-describedby only with `describe`.
   */
  getTriggerProps(id: string, options?: TooltipTriggerOptions): ReactProps
  /** Props for the tooltip of `id`: id, role="tooltip", aria-hidden, data-state (`open`/`closed`). */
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
