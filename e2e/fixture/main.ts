// The page the browser tests drive: the default kit with every feature, in
// plain JavaScript. `window.writeon` gives the tests the editor and a few hooks.
import {
  fontFamily,
  highlight,
  setFontFamily,
  setHighlight,
  setTextAlign,
  setTextColor,
  textAlign,
  textColor,
} from '@writeon/advanced/formatting'
import { advancedSchema } from '@writeon/advanced/schema'
import { video } from '@writeon/advanced/video'
import { createEditor, type DocJSON, type Editor } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import { officePaste } from '@writeon/html'
import '@writeon/kit/style.css'
import { mountToolbar } from '@writeon/kit'
import { mountAdvanced } from '@writeon/kit/advanced'
import { markdownPaste, whenLoaded } from '@writeon/markdown/paste'

const params = new URLSearchParams(location.search)
const content = params.get('doc')
const element = document.querySelector<HTMLElement>('#editor')
const toolbarHost = document.querySelector<HTMLElement>('#toolbar')
const root = document.querySelector<HTMLElement>('#root')
if (!element || !toolbarHost || !root) throw new Error('fixture markup')
if (params.get('theme') === 'dark') root.dataset.theme = 'dark'

const people = [
  { id: 'u1', label: 'Ada Lovelace', description: 'Mathematician' },
  { id: 'u2', label: 'Alan Turing', description: 'Computer scientist' },
  { id: 'u3', label: 'Grace Hopper', description: 'Rear admiral' },
]

const uploads: string[] = []

const editor: Editor = createEditor({
  element,
  extensions: [
    ...basic(),
    advancedSchema(),
    fontFamily({
      fonts: [
        { id: 'inter', label: 'Inter', css: 'Inter, sans-serif' },
        { id: 'serif', label: 'Serif', css: 'Georgia, serif' },
      ],
    }),
    textColor({ colors: [{ id: 'brand', label: 'Red', value: '#C00414' }] }),
    highlight(),
    textAlign(),
    video(),
    officePaste(),
    markdownPaste(),
  ],
  label: 'Fixture text',
  placeholder: 'Write something…',
  content: content ? (JSON.parse(content) as DocJSON) : null,
})

mountToolbar(toolbarHost, editor)
const advanced = mountAdvanced(root, editor, {
  slash: true,
  mentions: (query) => people.filter((p) => p.label.toLowerCase().includes(query.toLowerCase())),
  upload: async (file) => {
    uploads.push(file.name)
    await new Promise((resolve) => setTimeout(resolve, 50))
    return '/pixel.png'
  },
})

declare global {
  interface Window {
    writeon: {
      editor: Editor
      uploads: string[]
      ready: Promise<void>
      commands: {
        setFontFamily: typeof setFontFamily
        setTextColor: typeof setTextColor
        setHighlight: typeof setHighlight
        setTextAlign: typeof setTextAlign
      }
      /** Resolves once the Markdown paste parser (loaded on first focus) is in. */
      markdownReady: () => Promise<unknown>
    }
  }
}
window.writeon = {
  editor,
  uploads,
  ready: advanced.ready,
  commands: { setFontFamily, setTextColor, setHighlight, setTextAlign },
  markdownReady: whenLoaded,
}
