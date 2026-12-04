import type { Editor } from '@writeon/core'
import { matchesShortcut } from './platform'
import type { ElementProps, UIEvent } from './props'

/**
 * Something a positioning library can place a popup next to. Compatible with
 * Floating UI's virtual elements (`computePosition(reference, floating)`).
 */
export interface VirtualReference {
  /** The rectangle to place the popup next to, in viewport coordinates. */
  getBoundingClientRect(): DOMRect
  /** The editor element, for scroll and clipping ancestors. */
  readonly contextElement?: Element
}

/** Options for `createBubbleMenu()`. */
export interface BubbleMenuOptions {
  /**
   * When the bubble may show, on top of the built-in rules (text selected,
   * editor editable and focused, pointer not still selecting). Default:
   * not inside a code block.
   */
  shouldShow?: (editor: Editor) => boolean
  /**
   * Show the bubble for a selected node of this type (such as `'image'`),
   * next to the node, instead of for selected text. Default: text.
   */
  node?: string
  /** Moves keyboard focus from the editor into the bubble. Default `Alt-F10`; `false` turns it off. */
  focusShortcut?: string | false
  /** Prefix for element ids. Default: generated. */
  idPrefix?: string
}

/** Snapshot of a bubble menu. */
export interface BubbleMenuState {
  /** The bubble should be shown. */
  readonly open: boolean
}

/** Controller returned by `createBubbleMenu()`. */
export interface BubbleMenu {
  /** The current state; the same object until something changes. */
  getState(): BubbleMenuState
  /** Call `listener` on every state change; returns the unsubscribe function. */
  subscribe(listener: () => void): () => void
  /** Where the selection is on screen; pass it to your positioning code. */
  readonly reference: VirtualReference
  /** Move focus to the first control in the bubble (what the focus shortcut does). */
  focusFirst(): void
  /** Hide until the selection changes; focus goes back to the editor. */
  dismiss(): void
  /**
   * Props for the bubble element: id and data-state (`open` or `closed`). Escape
   * dismisses it, and mousedown outside form fields is prevented to keep the selection.
   */
  getBubbleProps(): ElementProps
}

let counter = 0

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

const EMPTY_RECT = { x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }

/**
 * Behaviour for a "bubble" toolbar that appears next to selected text, or
 * next to a selected node with `node` (such as an image toolbar).
 * Shows only for a real text selection in a focused, editable editor and
 * not while the pointer is still selecting. Keyboard users reach it with
 * `Alt-F10` and leave with Escape, which returns focus (and the selection)
 * to the editor. Renders and positions nothing: put a toolbar inside the
 * element that gets `getBubbleProps()`, and place it at `reference`.
 */
export function createBubbleMenu(editor: Editor, options: BubbleMenuOptions = {}): BubbleMenu {
  const id = `${options.idPrefix ?? `writeon-bubble-${++counter}`}`
  const shortcut = options.focusShortcut === undefined ? 'Alt-F10' : options.focusShortcut
  const nodeType = options.node
  const shouldShow =
    options.shouldShow ??
    (nodeType ? () => true : (ed: Editor) => ed.getSnapshot().block.type !== 'codeBlock')

  let selecting = false
  let focusInside = false
  // Escape hides the bubble until the selection changes.
  let dismissedAt: string | null = null
  let state: BubbleMenuState = { open: false }
  const listeners = new Set<() => void>()
  let detach: (() => void) | null = null

  const selectionKey = (): string => {
    const { from, to } = editor.getSnapshot().selection
    return `${from}:${to}`
  }

  const focusInBubble = (): boolean => {
    const bubble = element()
    return focusInside || (bubble !== null && bubble.contains(bubble.ownerDocument.activeElement))
  }

  function compute(): boolean {
    const snapshot = editor.getSnapshot()
    if (snapshot.selection.empty || !snapshot.editable) return false
    if (!snapshot.focused && !focusInBubble()) return false
    if (selecting) return false
    if (dismissedAt !== null) {
      if (dismissedAt === selectionKey()) return false
      dismissedAt = null
    }
    const selection = editor.pm.state.selection as { node?: { type: { name: string } } }
    if (nodeType) {
      if (selection.node?.type.name !== nodeType) return false
    } else if (selection.node) {
      // Only text selections: a selected image or cell block is not "text to format".
      return false
    }
    return shouldShow(editor)
  }

  let recheck: ReturnType<typeof setTimeout> | undefined

  function emit(): void {
    const open = compute()
    if (open === state.open) return
    // Losing focus may only mean it is moving from the editor into the
    // bubble: look again once the focus change has finished.
    if (!open && !editor.getSnapshot().focused && recheck === undefined) {
      recheck = setTimeout(() => {
        recheck = undefined
        set(compute())
      }, 0)
      return
    }
    set(open)
  }

  function set(open: boolean): void {
    clearTimeout(recheck)
    recheck = undefined
    if (open === state.open) return
    state = { open }
    for (const listener of [...listeners]) listener()
  }

  const element = (): HTMLElement | null =>
    typeof document === 'undefined' ? null : document.getElementById(id)

  function onPointerDown(event: Event): void {
    const dom = editor.pm.view?.dom
    if (dom && event.target instanceof Node && dom.contains(event.target)) {
      selecting = true
      // A new press in the editor undoes Escape, even on the same selection
      // (clicking the image again shows its toolbar again).
      dismissedAt = null
      emit()
    }
  }

  function onPointerUp(): void {
    if (!selecting) return
    selecting = false
    // Let the selection settle (ProseMirror reads it on the same event).
    setTimeout(emit, 0)
  }

  function onKeydown(event: KeyboardEvent): void {
    if (!shortcut || !state.open || !matchesShortcut(event, shortcut)) return
    const dom = editor.pm.view?.dom
    if (!dom || !(event.target instanceof Node) || !dom.contains(event.target)) return
    event.preventDefault()
    controller.focusFirst()
  }

  const reference: VirtualReference = {
    getBoundingClientRect() {
      const view = editor.pm.view
      if (!view) return EMPTY_RECT as DOMRect
      const { from, to } = view.state.selection
      if (nodeType) {
        const dom = view.nodeDOM(from)
        if (dom && dom.nodeType === 1) return (dom as Element).getBoundingClientRect()
      }
      try {
        const start = view.domAtPos(from)
        const end = view.domAtPos(to)
        const range = view.dom.ownerDocument.createRange()
        range.setStart(start.node, start.offset)
        range.setEnd(end.node, end.offset)
        const rect = range.getBoundingClientRect()
        if (rect.width > 0 || rect.height > 0) return rect
      } catch {
        // Fall through to coordinates.
      }
      const a = view.coordsAtPos(from)
      const b = view.coordsAtPos(to)
      const left = Math.min(a.left, b.left)
      const top = Math.min(a.top, b.top)
      const right = Math.max(a.right, b.right)
      const bottom = Math.max(a.bottom, b.bottom)
      return {
        x: left,
        y: top,
        left,
        top,
        right,
        bottom,
        width: right - left,
        height: bottom - top,
      } as DOMRect
    },
    get contextElement(): Element {
      // Before mount there is no editor element yet; the document root is a safe stand-in.
      return (editor.pm.view?.dom as Element | undefined) ?? document.documentElement
    },
  }

  const controller: BubbleMenu = {
    reference,
    getState() {
      if (!detach) {
        const open = compute()
        if (open !== state.open) state = { open }
      }
      return state
    },
    subscribe(listener) {
      listeners.add(listener)
      if (!detach) {
        const off = editor.subscribe(emit)
        if (typeof document !== 'undefined') {
          document.addEventListener('pointerdown', onPointerDown, true)
          document.addEventListener('pointerup', onPointerUp, true)
          document.addEventListener('keydown', onKeydown, true)
        }
        detach = () => {
          off()
          if (typeof document !== 'undefined') {
            document.removeEventListener('pointerdown', onPointerDown, true)
            document.removeEventListener('pointerup', onPointerUp, true)
            document.removeEventListener('keydown', onKeydown, true)
          }
        }
        emit()
      }
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0 && detach) {
          detach()
          detach = null
          clearTimeout(recheck)
          recheck = undefined
        }
      }
    },
    focusFirst() {
      const first = element()?.querySelector<HTMLElement>(FOCUSABLE)
      first?.focus()
    },
    dismiss() {
      dismissedAt = selectionKey()
      focusInside = false
      set(false)
      editor.focus()
    },
    getBubbleProps: () => ({
      attrs: { id, 'data-state': state.open ? 'open' : 'closed' },
      on: {
        // Clicking a button must not take the selection away from the editor.
        mousedown: (event) => {
          const target = event.target as HTMLElement | null
          if (!target?.closest?.('input, textarea, select')) event.preventDefault()
        },
        focusin: () => {
          focusInside = true
          emit()
        },
        focusout: (event: UIEvent) => {
          const next = (event as unknown as FocusEvent).relatedTarget as Node | null
          const bubble = element()
          if (next && bubble?.contains(next)) return
          focusInside = false
          // Defer: focus may be on its way back to the editor.
          setTimeout(emit, 0)
        },
        keydown: (event: UIEvent) => {
          if (event.key !== 'Escape') return
          event.preventDefault()
          controller.dismiss()
        },
      },
    }),
  }
  return controller
}
