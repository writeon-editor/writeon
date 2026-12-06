import { advancedSchema } from '@writeon/advanced/schema'
import {
  defineVideoProvider,
  video,
  vimeo,
  youtube,
} from '@writeon/advanced/video'
import { createEditor, type DocJSON } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import { mountToolbar } from '@writeon/kit'
import { mountAdvanced } from '@writeon/kit/advanced'
import '@writeon/kit/style.css'
import type { Messages } from '@writeon/ui'

export const html = `
<div class="writeon-root">
  <div class="toolbar"></div>
  <div class="writeon-content"></div>
</div>
<pre class="stored"></pre>`

// Video files on this site, played by the browser's <video>.
const ourVideos = defineVideoProvider({
  // Stored in documents: never rename it.
  name: 'ours',
  // Shown in the dialog: "A link from YouTube, Vimeo, Our videos."
  label: 'Our videos',
  kind: 'file',
  // The only ids accepted: digits.
  id: /^\d{1,12}$/,
  // Recognises /videos/1.mp4, with or without the site's address.
  fromUrl: (url) =>
    url.match(
      /^(?:https:\/\/writeon\.kamgapir\.uz)?\/videos\/(\d{1,12})\.mp4$/,
    )?.[1] ?? null,
  // The file and its poster, made from the id by your code.
  src: (id) => `/videos/${id}.mp4`,
  poster: (id) => `/videos/${id}.jpg`,
})

// `page` holds the markup above; `messages` are the UI texts, such as `uz`
// from '@writeon/ui/locales/uz'.
export default function demo(
  page: HTMLElement,
  messages: Messages,
): () => void {
  const find = (selector: string) =>
    page.querySelector(selector) as HTMLElement
  // Shows what the document stores for its videos.
  const show = (doc: DocJSON): void => {
    const videos = doc.content?.filter((node) => node.type === 'video')
    find('.stored').textContent = JSON.stringify(
      videos?.map((node) => node.attrs),
      null,
      2,
    )
  }
  const editor = createEditor({
    element: find('.writeon-content'),
    // The providers of this editor, in the order the dialog lists them.
    extensions: [
      ...basic(),
      advancedSchema(),
      video({ providers: [youtube(), vimeo(), ourVideos] }),
    ],
    label: 'Post',
    content: {
      type: 'doc',
      schemaVersion: 1,
      content: [
        { type: 'paragraph' },
        {
          type: 'video',
          attrs: {
            provider: 'ours',
            id: '1',
            title: 'Test pattern',
            start: null,
          },
        },
        { type: 'paragraph' },
      ],
    },
    // Only the provider and the id are stored, never the address.
    onChange: (e) => show(e.getJSON()),
  })
  show(editor.getJSON())
  const toolbar = mountToolbar(find('.toolbar'), editor, { messages })
  const advanced = mountAdvanced(find('.writeon-root'), editor, {
    messages,
  })
  return () => {
    advanced.destroy()
    toolbar.destroy()
    editor.destroy()
  }
}
