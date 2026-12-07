import type { Editor } from '@writeon/core'
import {
  type BubbleMenuOptions,
  type BubbleMenuState,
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
  type TooltipState,
  type TooltipTriggerOptions,
  type VideoDialogOptions,
  type VideoDialogState,
  type VirtualReference,
} from '@writeon/ui'
import { getCurrentScope, onScopeDispose, type ShallowRef, shallowRef } from 'vue'

/** Props for `v-bind` on a Vue element, with Vue event names (`onKeydown`). */
export type VueProps = Record<string, unknown>

/** Convert framework-neutral props from `@writeon/ui` to Vue props (`onKeydown`, not `onKeyDown`). */
export function toVueProps(props: ElementProps): VueProps {
  const out: VueProps = {}
  for (const [name, value] of Object.entries(props.attrs)) {
    if (value === undefined) continue
    out[name] = value
  }
  for (const [name, handler] of Object.entries(props.on)) {
    if (handler) out[`on${name.charAt(0).toUpperCase()}${name.slice(1)}`] = handler
  }
  return out
}

/** Subscribe a controller to a shallow ref for the lifetime of the current scope (client only). */
function track<T>(controller: {
  getState(): T
  subscribe(l: () => void): () => void
}): ShallowRef<T> {
  const state = shallowRef(controller.getState())
  if (typeof window === 'undefined') return state
  const off = controller.subscribe(() => {
    state.value = controller.getState()
  })
  if (getCurrentScope()) onScopeDispose(off)
  return state
}

/** Returned by `useToolbar()`. */
export interface UseToolbarResult {
  /** The items passed in `options`. */
  readonly items: readonly ToolbarItem[]
  /** The controller state as a shallow ref; updated on the client while the scope is alive. */
  readonly state: Readonly<ShallowRef<ToolbarState>>
  /**
   * Props for the toolbar element: role, aria-label, aria-orientation. Arrow keys, Home and End
   * move focus between enabled items.
   */
  getRootProps(): VueProps
  /**
   * Props for an item's button: aria-label, title with the shortcut, aria-keyshortcuts,
   * aria-pressed and data-state for toggles, disabled, roving tabindex. Click runs the command
   * without taking focus from the editor. Throws for an unknown id.
   */
  getItemProps(id: string): VueProps
  /** Add your own element (e.g. the link trigger) to the toolbar's arrow-key navigation. */
  getCustomItemProps(id: string, props: VueProps): VueProps
}

/**
 * Accessible toolbar behaviour. Options are read once, like `useEditor()`.
 *
 * @example
 * ```vue
 * <div v-bind="toolbar.getRootProps()">
 *   <button v-for="item in toolbar.items" :key="item.id" v-bind="toolbar.getItemProps(item.id)">…</button>
 * </div>
 * ```
 */
export function useToolbar(editor: Editor, options: ToolbarOptions): UseToolbarResult {
  const toolbar = createToolbar(editor, options)
  const state = track(toolbar)
  return {
    items: toolbar.items,
    state,
    // Reading state.value makes templates re-render when the toolbar changes.
    getRootProps: () => (void state.value, toVueProps(toolbar.getRootProps())),
    getItemProps: (id) => (void state.value, toVueProps(toolbar.getItemProps(id))),
    getCustomItemProps: (id, props) => {
      void state.value
      const added = toVueProps(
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

/** Returned by `useSuggestionMenu()`. */
export interface UseSuggestionMenuResult {
  /** The controller state as a shallow ref; updated on the client while the scope is alive. */
  readonly state: Readonly<ShallowRef<SuggestionMenuState>>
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
  getListboxProps(): VueProps
  /** Props for an option: id, role="option", aria-selected, data-active when highlighted. Click chooses it. */
  getOptionProps(id: string): VueProps
  /** A polite live region announcing how many options there are. */
  getStatusProps(): VueProps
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
  const menu = createSuggestionMenu(editor, options)
  const state = track(menu)
  return {
    state,
    reference: menu.reference,
    select: (id) => menu.select(id),
    dismiss: () => menu.dismiss(),
    getListboxProps: () => (void state.value, toVueProps(menu.getListboxProps())),
    getOptionProps: (id) => (void state.value, toVueProps(menu.getOptionProps(id))),
    getStatusProps: () => (void state.value, toVueProps(menu.getStatusProps())),
  }
}

/** Returned by `useBubbleMenu()`. */
export interface UseBubbleMenuResult {
  /** The controller state as a shallow ref; updated on the client while the scope is alive. */
  readonly state: Readonly<ShallowRef<BubbleMenuState>>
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
  getBubbleProps(): VueProps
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
  const bubble = createBubbleMenu(editor, options)
  const state = track(bubble)
  return {
    state,
    reference: bubble.reference,
    focusFirst: () => bubble.focusFirst(),
    dismiss: () => bubble.dismiss(),
    getBubbleProps: () => (void state.value, toVueProps(bubble.getBubbleProps())),
  }
}

/** Returned by `useImageDialog()`. */
export interface UseImageDialogResult {
  /** The controller state as a shallow ref; updated on the client while the scope is alive. */
  readonly state: Readonly<ShallowRef<ImageDialogState>>
  /** Open for the selected image (edit) or a new one (insert). */
  openDialog(): void
  /** Close without applying and focus the editor. Does nothing while closed. */
  close(): void
  /**
   * Props for the toolbar button: aria-label (add or edit image), aria-haspopup, aria-expanded,
   * data-state; disabled without image support. Click opens the dialog; mousedown is prevented
   * to keep the selection.
   */
  getTriggerProps(): VueProps
  /** The modal panel. Traps Tab inside and closes on Escape. */
  getDialogProps(): VueProps
  /** An optional full-screen layer behind the panel; a press on it closes the dialog. */
  getBackdropProps(): VueProps
  /** Props for the dialog title: the id the dialog's aria-labelledby points to. */
  getTitleProps(): VueProps
  /** Props for the form: submit validates and applies instead of submitting the page. */
  getFormProps(): VueProps
  /** Props for the address input: id, value, inputmode="url"; aria-invalid and aria-describedby on error. */
  getSrcInputProps(): VueProps
  /**
   * Props for the alternative text input: id, value, aria-required, aria-describedby (hint, and
   * error when invalid). Disabled and empty while the image is marked decorative.
   */
  getAltInputProps(): VueProps
  /** Props for the hint text the alt input's aria-describedby points to. */
  getAltHintProps(): VueProps
  /** Props for the "decorative image" checkbox. */
  getDecorativeProps(): VueProps
  /** Props for the error message: role="alert", hidden while there is no error. */
  getErrorProps(): VueProps
  /** Props for the Cancel button, which closes the dialog. */
  getCancelProps(): VueProps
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
  const dialog = createImageDialog(editor, options)
  const state = track(dialog)
  const props = (get: () => ElementProps) => (): VueProps => (void state.value, toVueProps(get()))
  return {
    state,
    openDialog: dialog.openDialog,
    close: () => dialog.close(),
    getTriggerProps: props(dialog.getTriggerProps),
    getDialogProps: props(dialog.getDialogProps),
    getBackdropProps: props(dialog.getBackdropProps),
    getTitleProps: props(dialog.getTitleProps),
    getFormProps: props(dialog.getFormProps),
    getSrcInputProps: props(dialog.getSrcInputProps),
    getAltInputProps: props(dialog.getAltInputProps),
    getAltHintProps: props(dialog.getAltHintProps),
    getDecorativeProps: props(dialog.getDecorativeProps),
    getErrorProps: props(dialog.getErrorProps),
    getCancelProps: props(dialog.getCancelProps),
  }
}

/** Returned by `useVideoDialog()`. */
export interface UseVideoDialogResult {
  /** The controller state as a shallow ref; updated on the client while the scope is alive. */
  readonly state: Readonly<ShallowRef<VideoDialogState>>
  /** Open for the selected video (edit) or a new one (insert). */
  openDialog(): void
  /** Close without applying and focus the editor. Does nothing while closed. */
  close(): void
  /**
   * Props for the toolbar button: aria-label (add or edit video), aria-haspopup, aria-expanded,
   * data-state; disabled without `video()`. Click opens the dialog; mousedown is prevented to
   * keep the selection.
   */
  getTriggerProps(): VueProps
  /** The modal panel. Traps Tab inside and closes on Escape. */
  getDialogProps(): VueProps
  /** An optional full-screen layer behind the panel; a press on it closes the dialog. */
  getBackdropProps(): VueProps
  /** Props for the dialog's heading (not the video title): the id aria-labelledby points to. */
  getTitleProps(): VueProps
  /** Props for the form: submit validates and applies instead of submitting the page. */
  getFormProps(): VueProps
  /** Props for the link input: id, value, inputmode="url", aria-describedby (hint, and error when invalid). */
  getUrlInputProps(): VueProps
  /** Props for the hint under the link input (the accepted sites). */
  getUrlHintProps(): VueProps
  /** Props for the video title input: id, value, maxlength, aria-describedby (its hint). */
  getTitleInputProps(): VueProps
  /** Props for the hint under the title input. */
  getTitleHintProps(): VueProps
  /** Props for the error message: role="alert", hidden while there is no error. */
  getErrorProps(): VueProps
  /** Props for the Cancel button, which closes the dialog. */
  getCancelProps(): VueProps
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
  const dialog = createVideoDialog(editor, options)
  const state = track(dialog)
  const props = (get: () => ElementProps) => (): VueProps => (void state.value, toVueProps(get()))
  return {
    state,
    openDialog: dialog.openDialog,
    close: () => dialog.close(),
    getTriggerProps: props(dialog.getTriggerProps),
    getDialogProps: props(dialog.getDialogProps),
    getBackdropProps: props(dialog.getBackdropProps),
    getTitleProps: props(dialog.getTitleProps),
    getFormProps: props(dialog.getFormProps),
    getUrlInputProps: props(dialog.getUrlInputProps),
    getUrlHintProps: props(dialog.getUrlHintProps),
    getTitleInputProps: props(dialog.getTitleInputProps),
    getTitleHintProps: props(dialog.getTitleHintProps),
    getErrorProps: props(dialog.getErrorProps),
    getCancelProps: props(dialog.getCancelProps),
  }
}

/** Returned by `useLinkPopover()`. */
export interface UseLinkPopoverResult {
  /** The controller state as a shallow ref; updated on the client while the scope is alive. */
  readonly state: Readonly<ShallowRef<LinkPopoverState>>
  /** Open the form, filled with the current link's address or `https://`, and focus the field. */
  openPopover(): void
  /** Close without applying. Focuses the editor unless `focusEditor` is false. */
  close(options?: { focusEditor?: boolean }): void
  /**
   * Props for the toolbar button: id, aria-label, title with the shortcut, aria-keyshortcuts,
   * aria-pressed (inside a link), aria-expanded, aria-controls. Click toggles the form.
   */
  getTriggerProps(): VueProps
  /** Props for the form: role="group", aria-label. Submit applies the address. */
  getFormProps(): VueProps
  /** Props for the address input: aria-label, value, aria-invalid on error. Escape closes. */
  getInputProps(): VueProps
  /** Props for the Remove button; hidden unless the selection is in a link. */
  getRemoveProps(): VueProps
  /** Props for the error message: role="alert", hidden while there is no error. */
  getErrorProps(): VueProps
}

/**
 * Link add/edit form behaviour: validation, Escape, focus handling and the
 * `Mod-k` shortcut (pass `shortcut: false` to turn it off). Options are read once.
 */
export function useLinkPopover(
  editor: Editor,
  options: LinkPopoverOptions = {},
): UseLinkPopoverResult {
  const link = createLinkPopover(editor, options)
  const state = track(link)
  const props = (get: () => ElementProps) => (): VueProps => (void state.value, toVueProps(get()))
  return {
    state,
    openPopover: link.openPopover,
    close: (closeOptions) => link.close(closeOptions),
    getTriggerProps: props(link.getTriggerProps),
    getFormProps: props(link.getFormProps),
    getInputProps: props(link.getInputProps),
    getRemoveProps: props(link.getRemoveProps),
    getErrorProps: props(link.getErrorProps),
  }
}

/** Returned by `useMenu()`. */
export interface UseMenuResult {
  /** The items passed in `options`. */
  readonly items: readonly MenuItem[]
  /** The controller state as a shallow ref; updated on the client while the scope is alive. */
  readonly state: Readonly<ShallowRef<MenuState>>
  /** Open and focus an enabled item: the checked one (default; else the first), the first or the last. */
  openMenu(focus?: 'selected' | 'first' | 'last'): void
  /** Close and move focus to the trigger (default), the editor, or nowhere. */
  close(options?: { focus?: 'editor' | 'trigger' | 'none' }): void
  /**
   * Props for the menu button: id, aria-label (menu label plus the checked item), aria-haspopup,
   * aria-expanded, aria-controls. Click toggles; ArrowDown, Enter and Space open the menu,
   * ArrowUp opens it on the last item.
   */
  getTriggerProps(): VueProps
  /**
   * Props for the menu: role="menu", aria-labelledby. Arrow keys, Home and End move focus, letters
   * jump by label, Enter and Space choose, Escape closes to the trigger, Tab closes.
   */
  getMenuProps(): VueProps
  /**
   * Props for an item: role `menuitemradio` with aria-checked for choices, `menuitem` for actions;
   * aria-disabled when it cannot run. Click selects it. Throws for an unknown id.
   */
  getItemProps(id: string): VueProps
}

/**
 * Menu button with one checked choice (e.g. the block type picker). Options are read once.
 *
 * @example
 * ```ts
 * const blockType = useMenu(editor, { items: basicBlockTypeItems(), label: 'Text style' })
 * ```
 */
export function useMenu(editor: Editor, options: MenuOptions): UseMenuResult {
  const menu = createMenu(editor, options)
  const state = track(menu)
  return {
    items: menu.items,
    state,
    openMenu: (focus) => menu.openMenu(focus),
    close: (closeOptions) => menu.close(closeOptions),
    getTriggerProps: () => (void state.value, toVueProps(menu.getTriggerProps())),
    getMenuProps: () => (void state.value, toVueProps(menu.getMenuProps())),
    getItemProps: (id) => (void state.value, toVueProps(menu.getItemProps(id))),
  }
}

/** Returned by `useTooltip()`. */
export interface UseTooltipResult {
  /** The controller state as a shallow ref; updated on the client while the scope is alive. */
  readonly state: Readonly<ShallowRef<TooltipState>>
  /** Show the tooltip for `id` at once, without the delay. */
  show(id: string): void
  /** Hide the visible tooltip at once. */
  hide(): void
  /**
   * Props for a trigger: shows its tooltip on hover (not touch) and focus after the delay, hides
   * on pointer leave, blur and mousedown. Adds aria-describedby only with `describe`.
   */
  getTriggerProps(id: string, options?: TooltipTriggerOptions): VueProps
  /** Props for the tooltip of `id`: id, role="tooltip", aria-hidden, data-state (`open`/`closed`). */
  getTooltipProps(id: string): VueProps
}

/**
 * Accessible tooltips (WCAG 1.4.13) for many triggers; one is visible at a
 * time. Combine trigger props with others using Vue's `mergeProps()`.
 */
export function useTooltip(options: TooltipOptions = {}): UseTooltipResult {
  const tooltip = createTooltip(options)
  const state = track(tooltip)
  return {
    state,
    show: tooltip.show,
    hide: tooltip.hide,
    getTriggerProps: (id, triggerOptions) => (
      void state.value, toVueProps(tooltip.getTriggerProps(id, triggerOptions))
    ),
    getTooltipProps: (id) => (void state.value, toVueProps(tooltip.getTooltipProps(id))),
  }
}
