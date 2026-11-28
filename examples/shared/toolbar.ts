import { basicBlockTypeItems, basicToolbarItems } from '@mfsv-rte/ui'
import uz from '@mfsv-rte/ui/locales/uz'

/** The library's ready-made items, in Uzbek. Headings live in the block type menu instead. */
export const toolbarItems = basicToolbarItems({
  messages: uz,
  exclude: ['heading1', 'heading2', 'heading3'],
})

/** "Oddiy matn", "1-darajali sarlavha", … for the block type menu. */
export const blockTypeItems = basicBlockTypeItems({ messages: uz })

/** What each button shows. The library leaves the visuals to you. */
export const icons: Record<string, string> = {
  undo: '↶',
  redo: '↷',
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

/** A preview of each block type inside the menu. */
export const blockTypePreview: Record<string, string> = {
  paragraph: 'text-sm',
  heading1: 'text-lg font-bold',
  heading2: 'text-base font-bold',
  heading3: 'text-sm font-bold',
}
