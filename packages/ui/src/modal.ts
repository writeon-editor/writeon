import type { UIEvent } from './props'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Keep Tab and Shift-Tab inside the dialog that received the keydown (WAI-ARIA modal dialog). */
export function trapTab(event: UIEvent): void {
  const root = event.currentTarget as HTMLElement | null
  const focusable = Array.from(root?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter(
    (element) => !element.hidden && element.getAttribute('aria-hidden') !== 'true',
  )
  if (focusable.length === 0) return
  const first = focusable[0] as HTMLElement
  const last = focusable[focusable.length - 1] as HTMLElement
  const active = root?.ownerDocument.activeElement
  if (event.shiftKey && (active === first || !root?.contains(active ?? null))) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && active === last) {
    event.preventDefault()
    first.focus()
  }
}

/** Focus the element with this id once it is rendered (the dialog may render a frame later). */
export function focusSoon(id: string, attempts = 10): void {
  if (typeof requestAnimationFrame === 'undefined') return
  requestAnimationFrame(() => {
    const element = document.getElementById(id)
    if (element) element.focus()
    else if (attempts > 1) focusSoon(id, attempts - 1)
  })
}

/**
 * Escape closes a modal even before focus has moved into it. Capture phase:
 * while the modal is open, the editor behind it must not act on the key.
 * `sync(open)` adds or removes the document listener.
 */
export function escapeCloses(close: () => void): { sync(open: boolean): void } {
  let attached = false
  const onKeydown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape') return
    event.preventDefault()
    event.stopPropagation()
    close()
  }
  return {
    sync(open) {
      if (typeof document === 'undefined' || attached === open) return
      attached = open
      if (open) document.addEventListener('keydown', onKeydown, true)
      else document.removeEventListener('keydown', onKeydown, true)
    },
  }
}
