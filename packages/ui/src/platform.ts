/** Apple platforms use Cmd where others use Ctrl (ProseMirror's "Mod"). */
export function isApplePlatform(): boolean {
  return typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.platform)
}

const APPLE_SYMBOLS: Record<string, string> = { Meta: '⌘', Shift: '⇧', Alt: '⌥', Control: '⌃' }

function parts(shortcut: string, apple: boolean): string[] {
  // "Mod-Shift-s" → ["Meta" | "Control", "Shift", "S"]; a trailing "-" is the minus key.
  const keys = shortcut.endsWith('--')
    ? [...shortcut.slice(0, -2).split('-'), '-']
    : shortcut.split('-')
  return keys.map((key, i) => {
    if (key === 'Mod') return apple ? 'Meta' : 'Control'
    if (key === 'Ctrl') return 'Control'
    if (key === 'Cmd') return 'Meta'
    return i === keys.length - 1 && key.length === 1 ? key.toUpperCase() : key
  })
}

/** `Mod-Shift-s` → `Meta+Shift+S` (Apple) or `Control+Shift+S`, for `aria-keyshortcuts`. */
export function ariaShortcut(shortcut: string, apple: boolean = isApplePlatform()): string {
  return parts(shortcut, apple).join('+')
}

/** `Mod-Shift-s` → `⌘⇧S` (Apple) or `Ctrl+Shift+S`, for tooltips. */
export function displayShortcut(shortcut: string, apple: boolean = isApplePlatform()): string {
  const keys = parts(shortcut, apple)
  if (apple) return keys.map((k) => APPLE_SYMBOLS[k] ?? k).join('')
  return keys.map((k) => (k === 'Control' ? 'Ctrl' : k)).join('+')
}

/** Whether a keyboard event matches a ProseMirror-style shortcut such as `Mod-k`. */
export function matchesShortcut(
  event: {
    key?: string
    metaKey?: boolean
    ctrlKey?: boolean
    shiftKey?: boolean
    altKey?: boolean
  },
  shortcut: string,
  apple: boolean = isApplePlatform(),
): boolean {
  const keys = parts(shortcut, apple)
  const key = keys[keys.length - 1]
  const want = new Set(keys.slice(0, -1))
  return (
    (event.key ?? '').toUpperCase() === key?.toUpperCase() &&
    !!event.metaKey === want.has('Meta') &&
    !!event.ctrlKey === want.has('Control') &&
    !!event.shiftKey === want.has('Shift') &&
    !!event.altKey === want.has('Alt')
  )
}
