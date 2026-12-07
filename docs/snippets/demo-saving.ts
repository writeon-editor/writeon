import { advancedSchema } from '@writeon/advanced/schema'
import { createEditor, type DocJSON, debounce } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import { toHTML } from '@writeon/html'
import '@writeon/kit/style.css'
import { toMarkdown } from '@writeon/markdown'

export const html = `
<div class="writeon-root">
  <div class="writeon-content"></div>
</div>
<p class="status" role="status"></p>
<label>Show <select>
  <option value="json">JSON (store this)</option>
  <option value="html">HTML</option>
  <option value="markdown">Markdown</option>
</select></label>
<pre class="saved"></pre>`

// The same extensions everywhere: editor, toHTML(), toMarkdown(), server.
const extensions = [...basic(), advancedSchema()]

// `page` holds the markup above.
export default function demo(page: HTMLElement): () => void {
  const find = (selector: string) =>
    page.querySelector(selector) as HTMLElement
  const status = find('.status')
  const format = find('select') as HTMLSelectElement
  const saved = find('.saved')
  let changes = 0
  let saves = 0
  let last: DocJSON | undefined

  const render = (): void => {
    status.textContent = `Changes: ${changes} · Saves: ${saves}`
    if (!last) return
    saved.textContent =
      format.value === 'html'
        ? toHTML(last, { extensions })
        : format.value === 'markdown'
          ? toMarkdown(last, { extensions })
          : JSON.stringify(last, null, 2)
  }

  // Your app sends the document to your server here, for example
  // fetch('/api/posts/1', { method: 'PUT', body: JSON.stringify(doc) }).
  const saveDraft = (doc: DocJSON): void => {
    saves += 1
    last = doc
    render()
  }

  // Waits until typing stops for 500 ms, then saves once.
  const save = debounce(() => saveDraft(editor.getJSON()), 500)

  const editor = createEditor({
    element: find('.writeon-content'),
    extensions,
    label: 'Draft',
    content: {
      type: 'doc',
      schemaVersion: 1,
      content: [
        {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: 'My draft' }],
        },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Type here and watch the ' },
            { type: 'text', text: 'saves', marks: [{ type: 'bold' }] },
            { type: 'text', text: '.' },
          ],
        },
      ],
    },
    onChange: () => {
      changes += 1
      render()
      save()
    },
  })

  saveDraft(editor.getJSON())
  format.addEventListener('change', render)
  return () => {
    save.cancel()
    format.removeEventListener('change', render)
    editor.destroy()
  }
}
