import { autoUpdate, computePosition, flip, offset, type Placement, shift } from '@floating-ui/dom'
import type { VirtualReference } from '@writeon/ui'

/** Keep `floating` next to `reference` while it is shown. Returns a stop function. */
export function follow(
  reference: VirtualReference,
  floating: HTMLElement,
  placement: Placement,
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
