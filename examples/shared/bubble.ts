import { autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom'
import type { VirtualReference } from '@mfsv-rte/ui'
import { basicToolbarItems } from '@mfsv-rte/ui'
import uz from '@mfsv-rte/ui/locales/uz'

/** What the bubble offers: inline formatting only. */
export const bubbleItems = basicToolbarItems({ messages: uz }).filter((item) =>
  ['bold', 'italic', 'underline', 'strike', 'code'].includes(item.id),
)

/**
 * Keep the bubble above the selection (below when there is no room), using
 * Floating UI with the reference the library gives. Returns a cleanup function.
 */
export function placeBubble(reference: VirtualReference, floating: HTMLElement): () => void {
  return placeFloating(reference, floating, 'top')
}

/** Place a popup next to a reference with Floating UI. Returns a cleanup function. */
export function placeFloating(
  reference: VirtualReference,
  floating: HTMLElement,
  placement: 'top' | 'bottom-start',
): () => void {
  return autoUpdate(reference, floating, () => {
    computePosition(reference, floating, {
      strategy: 'fixed',
      placement,
      middleware: [offset(8), flip(), shift({ padding: 8 })],
    }).then(({ x, y }) => {
      floating.style.left = `${x}px`
      floating.style.top = `${y}px`
    })
  })
}

export const bubbleClass = {
  panel:
    'fixed left-0 top-0 z-30 rounded-lg border border-zinc-200 bg-white p-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900',
  toolbar: 'flex items-center gap-0.5',
}
