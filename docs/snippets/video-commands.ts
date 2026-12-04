import {
  insertVideo,
  insertVideoFromUrl,
  parseVideoUrl,
  selectedVideo,
  updateVideo,
} from '@writeon/advanced/video'
import { createEditor } from '@writeon/core'
import { extensions } from './video-providers'

const editor = createEditor({ extensions, label: 'Post' })

// From an address. Returns false when no provider recognises it.
editor.run(
  insertVideoFromUrl('https://youtu.be/dQw4w9WgXcQ?t=42', {
    title: 'Launch day',
  }),
)

// From a provider and an id you already have.
editor.run(
  insertVideo({ provider: 'cdn', id: '1042', title: 'Store opening' }),
)

// Check an address first, for example in your own dialog.
const match = parseVideoUrl(editor, 'https://vimeo.com/76979871')
// → { provider: 'vimeo', id: '76979871', start: null }, or null
if (match) editor.run(insertVideo({ ...match, title: 'Our story' }))

// Change the selected video: its title, start, or another address.
if (selectedVideo(editor)) {
  editor.run(updateVideo({ title: 'Launch day (full)', start: null }))
}
