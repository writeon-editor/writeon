import { basicToolbarItems } from '@mfsv-rte/ui'
import uz from '@mfsv-rte/ui/locales/uz'

/** The library's ready-made items, in Uzbek. Behaviour and accessibility come from @mfsv-rte/ui. */
export const toolbarItems = basicToolbarItems({ messages: uz })

/** What each button shows. The library leaves the visuals to you. */
export const icons: Record<string, string> = {
  undo: '↶',
  redo: '↷',
  heading1: 'H1',
  heading2: 'H2',
  heading3: 'H3',
  bold: 'B',
  italic: 'I',
  underline: 'U',
  strike: 'S',
  code: '</>',
  bulletList: '•',
  orderedList: '1.',
  blockquote: '❝',
  clearFormatting: '⌫',
}
