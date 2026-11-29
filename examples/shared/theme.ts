export type Theme = 'light' | 'dark' | 'system'

const KEY = 'mfsv-rte-theme'

export const themeOptions: { value: Theme; label: string }[] = [
  { value: 'light', label: 'Yorug‘' },
  { value: 'dark', label: 'Qorong‘i' },
  { value: 'system', label: 'Tizim' },
]

/** Saved choice, or "system". Storage can be unavailable (private mode), so never throw. */
export function readTheme(): Theme {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'light' || value === 'dark' ? value : 'system'
  } catch {
    return 'system'
  }
}

/**
 * Save the choice and set `class="dark"` on <html>. In "system" mode it follows
 * the OS setting live. Returns a cleanup function.
 */
export function applyTheme(theme: Theme): () => void {
  try {
    if (theme === 'system') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, theme)
  } catch {
    // Not persisted; the choice still applies for this visit.
  }
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const update = (): void => {
    const dark = theme === 'dark' || (theme === 'system' && media.matches)
    document.documentElement.classList.toggle('dark', dark)
    // The default kit reads data-theme.
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }
  update()
  if (theme !== 'system') return () => {}
  media.addEventListener('change', update)
  return () => media.removeEventListener('change', update)
}
