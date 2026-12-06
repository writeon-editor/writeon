/**
 * Headless UI controllers: behaviour and accessibility as state and prop
 * getters for toolbars, menus, links, tooltips, the image dialog, the bubble
 * menu and suggestions. Renders nothing.
 *
 * @packageDocumentation
 * @module @writeon/ui
 */

export {
  type BasicToolbarItemId,
  type BasicToolbarItemsOptions,
  basicToolbarItems,
} from './basic-items'
export {
  type BubbleMenu,
  type BubbleMenuOptions,
  type BubbleMenuState,
  createBubbleMenu,
  type VirtualReference,
} from './bubble-menu'
export { applyProps } from './dom'
export {
  createImageDialog,
  type ImageDialog,
  type ImageDialogOptions,
  type ImageDialogState,
} from './image-dialog'
export {
  createLinkPopover,
  type LinkPopover,
  type LinkPopoverOptions,
  type LinkPopoverState,
} from './link-popover'
export {
  type BasicBlockTypeItemsOptions,
  basicBlockTypeItems,
  createMenu,
  type Menu,
  type MenuItem,
  type MenuOptions,
  type MenuState,
} from './menu'
export { en, type Messages, resolveMessages } from './messages'
export { ariaShortcut, displayShortcut, isApplePlatform, matchesShortcut } from './platform'
export { type ElementProps, mergeElementProps, type UIEvent, type UIEventName } from './props'
export {
  createSuggestionMenu,
  filterSuggestions,
  type SuggestionItem,
  type SuggestionMenu,
  type SuggestionMenuOptions,
  type SuggestionMenuState,
} from './suggestion'
export {
  createToolbar,
  formatMessage,
  type Toolbar,
  type ToolbarItem,
  type ToolbarOptions,
  type ToolbarState,
} from './toolbar'
export {
  createTooltip,
  type Tooltip,
  type TooltipOptions,
  type TooltipState,
  type TooltipTriggerOptions,
} from './tooltip'
export {
  createVideoDialog,
  type VideoDialog,
  type VideoDialogOptions,
  type VideoDialogState,
} from './video-dialog'
