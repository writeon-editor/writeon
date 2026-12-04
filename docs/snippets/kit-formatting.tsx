import {
  fontFamily,
  highlight,
  textAlign,
  textColor,
} from '@writeon/advanced/formatting'
import { advancedSchema } from '@writeon/advanced/schema'
import { basic } from '@writeon/core/presets'
import '@writeon/kit/style.css'
import { Advanced, Toolbar } from '@writeon/kit/react'
import { EditorContent, useEditor } from '@writeon/react'
import uz from '@writeon/ui/locales/uz'

// Each extension you add gets its menu in the toolbar.
// Leave one out, and its menu is not there.
const extensions = [
  ...basic(),
  advancedSchema(),
  fontFamily({
    fonts: [
      { id: 'inter', label: 'Inter', css: 'Inter, sans-serif' },
      { id: 'serif', label: 'Serif', css: 'Georgia, serif' },
    ],
  }),
  textColor({
    // Labels are read out by screen readers: use words, not hex codes.
    colors: [
      { id: 'brand', label: 'Qizil', value: '#C00414' },
      { id: 'muted', label: 'Kulrang', value: '#475467' },
      { id: 'success', label: 'Yashil', value: '#067647' },
    ],
  }),
  // The default palette's labels are in English: name them in your language.
  highlight({
    colors: [
      { id: 'yellow', label: 'Sariq', value: '#FEF08A' },
      { id: 'green', label: 'Yashil', value: '#BBF7D0' },
    ],
  }),
  textAlign(),
]

export function ArticleEditor() {
  const editor = useEditor({ extensions, label: 'Maqola' })

  return (
    <div className="writeon-root">
      <Toolbar editor={editor} messages={uz} />
      <EditorContent editor={editor} className="writeon-content" />
      {/* Adds the font, colour, highlight and alignment menus to the toolbar above. */}
      <Advanced editor={editor} messages={uz} />
    </div>
  )
}
