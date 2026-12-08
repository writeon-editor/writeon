import { createEditor } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import '@writeon/kit/style.css'

export const html = `
<div class="writeon-root">
  <div class="writeon-content"></div>
</div>
<pre class="json"></pre>`

// `page` holds the markup above.
export default function demo(page: HTMLElement): () => void {
  const json = page.querySelector('.json') as HTMLElement
  const editor = createEditor({
    element: page.querySelector('.writeon-content') as HTMLElement,
    extensions: basic(),
    label: 'Note',
    // Content is the same JSON the editor gives back.
    content: {
      type: 'doc',
      schemaVersion: 1,
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Hello ' },
            { type: 'text', text: 'world', marks: [{ type: 'bold' }] },
          ],
        },
      ],
    },
    // After every change: this is what you store.
    onChange: (editor) => {
      json.textContent = JSON.stringify(editor.getJSON(), null, 2)
    },
  })
  json.textContent = JSON.stringify(editor.getJSON(), null, 2)
  return () => editor.destroy()
}
