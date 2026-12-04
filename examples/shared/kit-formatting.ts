import { fontFamily, highlight, textAlign, textColor } from '@writeon/advanced/formatting'

/**
 * Font, text colour, highlight and alignment for the kit demo. With these in the editor,
 * <Advanced /> adds their menus to the toolbar; the palettes are what the
 * documents may contain.
 */
export const kitFormatting = [
  fontFamily({
    fonts: [
      { id: 'serif', label: 'Serif', css: 'Georgia, "Times New Roman", serif' },
      { id: 'mono', label: 'Monospace', css: 'ui-monospace, Menlo, Consolas, monospace' },
    ],
  }),
  textColor({
    colors: [
      { id: 'red', label: 'Qizil', value: '#C00414' },
      { id: 'blue', label: 'Ko‘k', value: '#1D4ED8' },
      { id: 'green', label: 'Yashil', value: '#15803D' },
      { id: 'gray', label: 'Kulrang', value: '#475467' },
    ],
  }),
  highlight({
    colors: [
      { id: 'yellow', label: 'Sariq', value: '#FEF08A' },
      { id: 'green', label: 'Yashil', value: '#BBF7D0' },
      { id: 'blue', label: 'Moviy', value: '#BFDBFE' },
      { id: 'pink', label: 'Pushti', value: '#FBCFE8' },
    ],
  }),
  textAlign(),
]
