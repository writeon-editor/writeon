import { advancedSchema } from '@writeon/advanced/schema'
import { video } from '@writeon/advanced/video'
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
    // video() allows YouTube and Vimeo.
    extensions: [...basic(), advancedSchema(), video()],
    label: 'Post',
    content: {
      type: 'doc',
      schemaVersion: 1,
      content: [
        { type: 'paragraph' },
        {
          type: 'video',
          attrs: {
            provider: 'youtube',
            id: 'aqz-KE-bpKQ',
            title: 'Big Buck Bunny',
            start: null,
          },
        },
        { type: 'paragraph' },
      ],
    },
  })
  const toolbar = mountToolbar(find('.toolbar'), editor, { messages })
  // Sees video() in the editor and adds the Video button, the / command,
  // the dialog and the toolbar of a selected video.
  const advanced = mountAdvanced(find('.writeon-root'), editor, {
    messages,
  })
  return () => {
    advanced.destroy()
    toolbar.destroy()
    editor.destroy()
  }
}
