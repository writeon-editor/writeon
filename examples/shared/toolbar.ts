import type { Command, Editor } from '@mfsv-rte/core'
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
} from '@mfsv-rte/core/commands'

// ProseMirror's "Mod" is Cmd on Apple platforms and Ctrl elsewhere; announce the real key.
const isApple = typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.platform)
const mod = (keys: string): string => keys.replace('Mod', isApple ? 'Meta' : 'Control')

/** One toolbar button. Shared by the React and Vue examples. */
export interface ToolbarItem {
  id: string
  /** Visible text on the button. */
  text: string
  /** Accessible name (also the tooltip). */
  label: string
  /** For aria-keyshortcuts. */
  shortcut?: string
  command: () => Command
  /** Toggle buttons get aria-pressed; plain actions do not. */
  isActive?: (editor: Editor) => boolean
}

export const toolbarGroups: ToolbarItem[][] = [
  [
    { id: 'undo', text: '↶', label: 'Bekor qilish', shortcut: mod('Mod+Z'), command: undo },
    { id: 'redo', text: '↷', label: 'Qaytarish', shortcut: mod('Mod+Shift+Z'), command: redo },
  ],
  [1, 2, 3].map((level) => ({
    id: `h${level}`,
    text: `H${level}`,
    label: `${level}-darajali sarlavha`,
    shortcut: mod(`Mod+Alt+${level}`),
    command: () => toggleHeading(level),
    isActive: (e: Editor) => e.isActive('heading', { level }),
  })),
  [
    mark('bold', 'B', 'Qalin', mod('Mod+B'), toggleBold),
    mark('italic', 'I', 'Kursiv', mod('Mod+I'), toggleItalic),
    mark('underline', 'U', 'Tagiga chizilgan', mod('Mod+U'), toggleUnderline),
    mark('strike', 'S', 'O‘chirilgan', mod('Mod+Shift+S'), toggleStrike),
    mark('code', '</>', 'Kod', mod('Mod+E'), toggleCode),
  ],
  [
    node('bulletList', '•', 'Belgili ro‘yxat', mod('Mod+Shift+8'), toggleBulletList),
    node('orderedList', '1.', 'Raqamli ro‘yxat', mod('Mod+Shift+7'), toggleOrderedList),
    node('blockquote', '❝', 'Iqtibos', mod('Mod+Shift+B'), toggleBlockquote),
  ],
  [
    {
      id: 'clear',
      text: '⌫',
      label: 'Formatni tozalash',
      shortcut: mod('Mod+\\'),
      command: clearFormatting,
    },
  ],
]

function mark(
  id: string,
  text: string,
  label: string,
  shortcut: string,
  command: () => Command,
): ToolbarItem {
  return { id, text, label, shortcut, command, isActive: (e) => e.isActive(id) }
}
function node(
  id: string,
  text: string,
  label: string,
  shortcut: string,
  command: () => Command,
): ToolbarItem {
  return { id, text, label, shortcut, command, isActive: (e) => e.isActive(id) }
}

/** State the toolbar renders: which buttons are pressed and which are enabled. */
export interface ToolbarState {
  active: Record<string, boolean>
  enabled: Record<string, boolean>
  link: string | null
}

export function readToolbarState(editor: Editor): ToolbarState {
  const active: Record<string, boolean> = {}
  const enabled: Record<string, boolean> = {}
  for (const item of toolbarGroups.flat()) {
    if (item.isActive) active[item.id] = item.isActive(editor)
    enabled[item.id] = editor.can(item.command())
  }
  const linkMark = editor.pm.state.selection.$from
    .marks()
    .find((m: { type: { name: string } }) => m.type.name === 'link')
  return {
    active,
    enabled,
    link: editor.isActive('link') ? String(linkMark?.attrs.href ?? '') : null,
  }
}

/** Shallow comparison so frameworks skip re-rendering when nothing visible changed. */
export function sameToolbarState(a: ToolbarState, b: ToolbarState): boolean {
  return a.link === b.link && sameRecord(a.active, b.active) && sameRecord(a.enabled, b.enabled)
}
function sameRecord(a: Record<string, boolean>, b: Record<string, boolean>): boolean {
  return Object.keys(a).every((k) => a[k] === b[k])
}

/** Roving tabindex for role="toolbar": one Tab stop, arrows move between buttons. */
export function handleToolbarKeys(event: KeyboardEvent): void {
  const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End']
  if (!keys.includes(event.key)) return
  const toolbar = event.currentTarget as HTMLElement
  const buttons = [...toolbar.querySelectorAll<HTMLButtonElement>('button:not([disabled])')]
  const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
  let next = index
  if (event.key === 'ArrowRight') next = (index + 1) % buttons.length
  if (event.key === 'ArrowLeft') next = (index - 1 + buttons.length) % buttons.length
  if (event.key === 'Home') next = 0
  if (event.key === 'End') next = buttons.length - 1
  event.preventDefault()
  for (const b of buttons) b.tabIndex = -1
  const target = buttons[next]
  if (target) {
    target.tabIndex = 0
    target.focus()
  }
}
