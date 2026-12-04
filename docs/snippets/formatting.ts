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
import { createEditor } from '@writeon/core'
import { basic } from '@writeon/core/presets'

// The values your design allows. Documents store only the ids.
export const extensions = [
  ...basic(),
  fontFamily({
    fonts: [
      { id: 'inter', label: 'Inter', css: 'Inter, sans-serif' },
      { id: 'serif', label: 'Serif', css: 'Georgia, serif' },
    ],
  }),
  textColor({
    colors: [
      { id: 'brand', label: 'Red', value: '#C00414' },
      { id: 'muted', label: 'Gray', value: '#475467' },
    ],
  }),
  // Yellow, green, blue and pink; or highlight({ colors }) with your own.
  highlight(),
  textAlign(),
]

const editor = createEditor({ extensions, label: 'Post' })

// On the selection, or on what is typed next.
editor.run(setFontFamily('serif'))
editor.run(setTextColor('brand'))
editor.run(setHighlight('yellow'))

// On the selected paragraphs and headings.
editor.run(setTextAlign('center'))

// null removes the font, the colour or the highlight.
editor.run(setFontFamily(null))
