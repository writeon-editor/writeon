import {
  fontFamily,
  setFontFamily,
  setTextAlign,
  setTextColor,
  textAlign,
  textColor,
} from '@mfsv-rte/advanced/formatting'
import { createEditor } from '@mfsv-rte/core'
import { basic } from '@mfsv-rte/core/presets'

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
  textAlign(),
]

const editor = createEditor({ extensions, label: 'Post' })

// On the selection, or on what is typed next.
editor.run(setFontFamily('serif'))
editor.run(setTextColor('brand'))

// On the selected paragraphs and headings.
editor.run(setTextAlign('center'))

// null removes the font or the colour.
editor.run(setFontFamily(null))
