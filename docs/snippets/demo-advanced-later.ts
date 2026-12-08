import { advancedSchema } from '@writeon/advanced/schema'
import { createEditor, type NodeJSON } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import '@writeon/kit/style.css'

export const html = `
<button type="button">Turn on advanced</button>
<p class="status" role="status">Advanced: not loaded.</p>
<div class="writeon-root">
  <div class="writeon-content"></div>
</div>`

const text = (value: string): NodeJSON => ({
  type: 'paragraph',
  content: [{ type: 'text', text: value }],
})
const cell = (type: string, value: string): NodeJSON => ({
  type,
  content: [text(value)],
})

// `page` holds the markup above.
export default function demo(page: HTMLElement): () => void {
  const button = page.querySelector('button') as HTMLButtonElement
  const status = page.querySelector('.status') as HTMLElement
  const editor = createEditor({
    element: page.querySelector('.writeon-content') as HTMLElement,
    // Only the node types: tables and task lists open and show.
    extensions: [...basic(), advancedSchema()],
    label: 'Notes',
    content: {
      type: 'doc',
      schemaVersion: 1,
      content: [
        {
          type: 'taskList',
          content: [
            {
              type: 'taskItem',
              attrs: { checked: true },
              content: [text('Write the post')],
            },
            {
              type: 'taskItem',
              attrs: { checked: false },
              content: [text('Add a table')],
            },
          ],
        },
        {
          type: 'table',
          content: [
            {
              type: 'tableRow',
              content: [
                cell('tableHeader', 'Day'),
                cell('tableHeader', 'Plan'),
              ],
            },
            {
              type: 'tableRow',
              content: [
                cell('tableCell', 'Monday'),
                cell('tableCell', 'Draft'),
              ],
            },
          ],
        },
        text(
          'Type here, then press the button: the text and Undo stay.',
        ),
      ],
    },
  })

  const onClick = async (): Promise<void> => {
    button.disabled = true
    status.textContent = 'Advanced: loading…'
    // The behaviour comes in a separate file, loaded now.
    await editor.extend(() => import('@writeon/advanced'))
    status.textContent = 'Advanced: on.'
    editor.focus()
  }
  button.addEventListener('click', onClick)

  return () => {
    button.removeEventListener('click', onClick)
    editor.destroy()
  }
}
