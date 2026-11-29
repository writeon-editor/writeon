import type { Editor } from '@mfsv-rte/core'
import {
  applyProps,
  basicToolbarItems,
  createToolbar,
} from '@mfsv-rte/ui'

// Your markup, our behaviour: roving tabindex, arrow keys,
// aria-pressed, disabled state from editor.can(), shortcut hints.
export function renderToolbar(
  root: HTMLElement,
  editor: Editor,
): () => void {
  const items = basicToolbarItems()
  const toolbar = createToolbar(editor, { items })

  // Create the buttons once.
  const buttons = toolbar.items.map((item) => {
    const button = document.createElement('button')
    button.className = 'my-button'
    button.textContent = item.label
    root.append(button)
    return { id: item.id, button }
  })

  // Apply the current attributes and handlers, on every change.
  const render = (): void => {
    applyProps(root, toolbar.getRootProps())
    for (const { id, button } of buttons) {
      applyProps(button, toolbar.getItemProps(id))
    }
  }

  render()
  return toolbar.subscribe(render)
}
