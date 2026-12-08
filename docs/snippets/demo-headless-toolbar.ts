import { createEditor } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import '@writeon/kit/style.css'
import {
  applyProps,
  basicToolbarItems,
  createToolbar,
  type Messages,
} from '@writeon/ui'

export const html = `
<div class="toolbar"></div>
<div class="writeon-root">
  <div class="writeon-content"></div>
</div>
<p>What <code>getItemProps('bold')</code> returns now:</p>
<pre class="props"></pre>`

// `page` holds the markup above; `messages` are the UI texts, such as `uz`
// from '@writeon/ui/locales/uz'.
export default function demo(
  page: HTMLElement,
  messages: Messages,
): () => void {
  const root = page.querySelector('.toolbar') as HTMLElement
  const props = page.querySelector('.props') as HTMLElement
  const editor = createEditor({
    element: page.querySelector('.writeon-content') as HTMLElement,
    extensions: basic(),
    label: 'Note',
    placeholder: 'Type, select text, press Bold…',
  })
  const toolbar = createToolbar(editor, {
    items: basicToolbarItems({
      messages,
      // Leave some out, to keep the example short.
      exclude: [
        'heading1',
        'heading2',
        'heading3',
        'underline',
        'strike',
        'code',
        'orderedList',
        'clearFormatting',
      ],
    }),
    messages,
  })

  // Your markup: plain buttons with the item's label.
  const buttons = toolbar.items.map((item) => {
    const button = document.createElement('button')
    button.textContent = item.label
    root.append(button)
    return { id: item.id, button }
  })

  // On every change, put the toolbar's attributes and handlers on them.
  const render = (): void => {
    applyProps(root, toolbar.getRootProps())
    for (const { id, button } of buttons)
      applyProps(button, toolbar.getItemProps(id))
    const { attrs, on } = toolbar.getItemProps('bold')
    props.textContent = JSON.stringify(
      { attrs, on: Object.keys(on) },
      null,
      2,
    )
  }
  render()
  // The toolbar follows the editor only while someone listens.
  const off = toolbar.subscribe(render)

  return () => {
    off()
    for (const { button } of buttons) button.remove()
    editor.destroy()
  }
}
