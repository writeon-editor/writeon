import {
  fontFamily,
  highlight,
  textAlign,
  textColor,
} from '@writeon/advanced/formatting'
import { advancedSchema } from '@writeon/advanced/schema'
import { createEditor } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import { mountToolbar } from '@writeon/kit'
import { mountAdvanced } from '@writeon/kit/advanced'
import '@writeon/kit/style.css'
import type { Messages } from '@writeon/ui'

export const html = `
<div class="writeon-root">
  <div class="toolbar"></div>
  <div class="writeon-content"></div>
</div>`

// `page` holds the markup above; `messages` are the UI texts, such as `uz`
// from '@writeon/ui/locales/uz'.
export default function demo(
  page: HTMLElement,
  messages: Messages,
): () => void {
  const find = (selector: string) =>
    page.querySelector(selector) as HTMLElement
  const editor = createEditor({
    element: find('.writeon-content'),
    // Each formatting extension here gets its menu in the toolbar.
    extensions: [
      ...basic(),
      advancedSchema(),
      fontFamily({
        fonts: [
          { id: 'sans', label: 'Sans', css: 'system-ui, sans-serif' },
          { id: 'serif', label: 'Serif', css: 'Georgia, serif' },
        ],
      }),
      textColor({
        // Screen readers read the labels: use words, not hex codes.
        colors: [
          { id: 'brand', label: 'Red', value: '#C00414' },
          { id: 'muted', label: 'Gray', value: '#475467' },
        ],
      }),
      highlight(),
      textAlign(),
    ],
    label: 'Post',
    content: {
      type: 'doc',
      schemaVersion: 1,
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Select some text, then open the ' },
            {
              type: 'text',
              text: 'font',
              marks: [{ type: 'fontFamily', attrs: { font: 'serif' } }],
            },
            { type: 'text', text: ', ' },
            {
              type: 'text',
              text: 'colour',
              marks: [{ type: 'textColor', attrs: { color: 'brand' } }],
            },
            { type: 'text', text: ' or ' },
            {
              type: 'text',
              text: 'highlight',
              marks: [
                { type: 'highlight', attrs: { color: 'yellow' } },
              ],
            },
            { type: 'text', text: ' menu in the toolbar.' },
          ],
        },
      ],
    },
  })
  const toolbar = mountToolbar(find('.toolbar'), editor, { messages })
  // Sees the formatting extensions and adds their menus to the toolbar.
  const advanced = mountAdvanced(find('.writeon-root'), editor, {
    messages,
  })
  return () => {
    advanced.destroy()
    toolbar.destroy()
    editor.destroy()
  }
}
