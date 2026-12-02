import type { Command, Editor } from '@writeon/core'
import {
  clearFormatting,
  redo,
  toggleBlockquote,
  toggleBold,
  toggleBulletList,
  toggleCode,
  toggleHeading,
  toggleItalic,
  toggleOrderedList,
  toggleStrike,
  toggleUnderline,
  undo,
} from '@writeon/core/commands'
import { type Messages, resolveMessages } from './messages'
import { formatMessage, type ToolbarItem } from './toolbar'

/** Ids of the items `basicToolbarItems()` returns. */
export type BasicToolbarItemId =
  | 'undo'
  | 'redo'
  | 'heading1'
  | 'heading2'
  | 'heading3'
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strike'
  | 'code'
  | 'bulletList'
  | 'orderedList'
  | 'blockquote'
  | 'clearFormatting'

/** Options for `basicToolbarItems()`. */
export interface BasicToolbarItemsOptions {
  /** Labels to override; English by default. */
  messages?: Partial<Messages>
  /** Items to leave out. */
  exclude?: readonly BasicToolbarItemId[]
}

/**
 * Toolbar items for the `basic()` preset, in display order with groups for
 * separators. Labels come from `messages` (English by default).
 *
 * @example
 * ```ts
 * import uz from '@writeon/ui/locales/uz'
 * basicToolbarItems({ messages: uz, exclude: ['strike'] })
 * ```
 */
export function basicToolbarItems(options: BasicToolbarItemsOptions = {}): ToolbarItem[] {
  const m = resolveMessages(options.messages)
  const exclude = new Set(options.exclude ?? [])
  const mark = (
    id: BasicToolbarItemId,
    label: string,
    shortcut: string,
    command: () => Command,
  ): ToolbarItem => ({
    id,
    label,
    shortcut,
    command,
    group: 'marks',
    isActive: (editor: Editor) => editor.isActive(id),
  })
  const block = (
    id: BasicToolbarItemId,
    label: string,
    shortcut: string,
    command: () => Command,
  ): ToolbarItem => ({
    id,
    label,
    shortcut,
    command,
    group: 'blocks',
    isActive: (editor: Editor) => editor.isActive(id),
  })
  const headings = ([1, 2, 3] as const).map(
    (level): ToolbarItem => ({
      id: `heading${level}`,
      label: formatMessage(m.heading, { level }),
      shortcut: `Mod-Alt-${level}`,
      command: () => toggleHeading(level),
      group: 'headings',
      isActive: (editor: Editor) => editor.isActive('heading', { level }),
    }),
  )
  const all: ToolbarItem[] = [
    { id: 'undo', label: m.undo, shortcut: 'Mod-z', command: undo, group: 'history' },
    { id: 'redo', label: m.redo, shortcut: 'Mod-Shift-z', command: redo, group: 'history' },
    ...headings,
    mark('bold', m.bold, 'Mod-b', toggleBold),
    mark('italic', m.italic, 'Mod-i', toggleItalic),
    mark('underline', m.underline, 'Mod-u', toggleUnderline),
    mark('strike', m.strike, 'Mod-Shift-s', toggleStrike),
    mark('code', m.code, 'Mod-e', toggleCode),
    block('bulletList', m.bulletList, 'Mod-Shift-8', toggleBulletList),
    block('orderedList', m.orderedList, 'Mod-Shift-7', toggleOrderedList),
    block('blockquote', m.blockquote, 'Mod-Shift-b', toggleBlockquote),
    {
      id: 'clearFormatting',
      label: m.clearFormatting,
      shortcut: 'Mod-\\',
      command: clearFormatting,
      group: 'clear',
    },
  ]
  return all.filter((item) => !exclude.has(item.id as BasicToolbarItemId))
}
