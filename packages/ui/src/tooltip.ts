import type { ElementProps, UIEvent } from './props'

/** Options for `createTooltip()`. */
export interface TooltipOptions {
  /** Milliseconds before a tooltip appears on hover or focus. Default 500. */
  delay?: number
  /** Milliseconds before it hides after the pointer leaves (time to move onto it). Default 150. */
  closeDelay?: number
  /** After a tooltip closes, the next one within this window opens at once. Default 300. */
  skipDelayWindow?: number
  /** Prefix for element ids. Default: generated. */
  idPrefix?: string
}

/** Snapshot of a tooltip controller. */
export interface TooltipState {
  /** Id of the trigger whose tooltip should be shown, or null. */
  readonly activeId: string | null
}

/** Options for `Tooltip.getTriggerProps()`. */
export interface TooltipTriggerOptions {
  /**
   * Link the tooltip with `aria-describedby`. Leave off (default) when the
   * tooltip repeats the trigger's accessible name and shortcut, so screen
   * readers do not read it twice; turn on when it adds information.
   */
  describe?: boolean
}

/** Controller returned by `createTooltip()`. */
export interface Tooltip {
  /** The current state; the same object until something changes. */
  getState(): TooltipState
  /** Call `listener` on every state change; returns the unsubscribe function. */
  subscribe(listener: () => void): () => void
  /** Show the tooltip for `id` at once, without the delay. */
  show(id: string): void
  /** Hide the visible tooltip at once. */
  hide(): void
  /**
   * Props for a trigger: shows its tooltip on hover (not touch) and focus after the delay, hides
   * on pointer leave, blur and mousedown. Adds aria-describedby only with `describe`.
   */
  getTriggerProps(id: string, options?: TooltipTriggerOptions): ElementProps
  /** Props for the tooltip of `id`: id, role="tooltip", aria-hidden, data-state (`open`/`closed`). */
  getTooltipProps(id: string): ElementProps
}

let counter = 0

/**
 * Tooltips that meet WCAG 1.4.13 (content on hover or focus): shown on hover
 * and keyboard focus after a delay, dismissable with Escape without moving
 * focus, hoverable (moving onto the tooltip keeps it open), and persistent
 * until the pointer or focus leaves. Not shown for touch input. One
 * controller serves many triggers; one tooltip is visible at a time.
 */
export function createTooltip(options: TooltipOptions = {}): Tooltip {
  const delay = options.delay ?? 500
  const closeDelay = options.closeDelay ?? 150
  const skipWindow = options.skipDelayWindow ?? 300
  const prefix = options.idPrefix ?? `writeon-tooltip-${++counter}`
  const tooltipId = (id: string): string => `${prefix}-${id}`

  let activeId: string | null = null
  let state: TooltipState = { activeId }
  let openTimer: ReturnType<typeof setTimeout> | undefined
  let closeTimer: ReturnType<typeof setTimeout> | undefined
  let lastClosedAt = Number.NEGATIVE_INFINITY
  const listeners = new Set<() => void>()

  function set(next: string | null): void {
    if (next === activeId) return
    if (activeId !== null && next === null) lastClosedAt = Date.now()
    activeId = next
    state = { activeId }
    if (typeof document !== 'undefined') {
      if (activeId !== null) document.addEventListener('keydown', onEscape, true)
      else document.removeEventListener('keydown', onEscape, true)
    }
    for (const listener of [...listeners]) listener()
  }

  function clearTimers(): void {
    clearTimeout(openTimer)
    clearTimeout(closeTimer)
  }

  function onEscape(event: KeyboardEvent): void {
    // Dismiss without moving focus or the pointer. Do not stop the event:
    // Escape may also close something else (a menu, the link form).
    if (event.key === 'Escape') controller.hide()
  }

  function scheduleShow(id: string): void {
    clearTimers()
    if (activeId === id) return
    // Moving between triggers while a tooltip is (or just was) open: no wait.
    if (activeId !== null || Date.now() - lastClosedAt < skipWindow) set(id)
    else openTimer = setTimeout(() => set(id), delay)
  }

  function scheduleHide(): void {
    clearTimeout(openTimer)
    clearTimeout(closeTimer)
    closeTimer = setTimeout(() => set(null), closeDelay)
  }

  const controller: Tooltip = {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0) {
          clearTimers()
          if (typeof document !== 'undefined')
            document.removeEventListener('keydown', onEscape, true)
        }
      }
    },
    show(id) {
      clearTimers()
      set(id)
    },
    hide() {
      clearTimers()
      set(null)
    },
    getTriggerProps(id, triggerOptions) {
      return {
        attrs: {
          'aria-describedby':
            triggerOptions?.describe && activeId === id ? tooltipId(id) : undefined,
        },
        on: {
          pointerenter: (event: UIEvent) => {
            if (event.pointerType === 'touch') return
            scheduleShow(id)
          },
          pointerleave: () => scheduleHide(),
          focus: () => scheduleShow(id),
          blur: () => controller.hide(),
          // Pressing the button answers the question the tooltip was for.
          mousedown: () => controller.hide(),
        },
      }
    },
    getTooltipProps(id) {
      return {
        attrs: {
          id: tooltipId(id),
          role: 'tooltip',
          // The visible text repeats the trigger's name and shortcut, so it is
          // always hidden from screen readers. A trigger that opts into
          // aria-describedby still gets it as its description: references
          // read hidden text too.
          'aria-hidden': 'true',
          'data-state': activeId === id ? 'open' : 'closed',
        },
        on: {
          // Hoverable: moving onto the tooltip keeps it open.
          pointerenter: () => clearTimeout(closeTimer),
          pointerleave: () => scheduleHide(),
        },
      }
    },
  }
  return controller
}
