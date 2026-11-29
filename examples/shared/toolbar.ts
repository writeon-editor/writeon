import { basicBlockTypeItems, basicToolbarItems } from '@mfsv-rte/ui'
import uz from '@mfsv-rte/ui/locales/uz'
import { advancedItems } from './advanced'

/** The library's ready-made items, in Uzbek. Headings live in the block type menu instead. */
export const toolbarItems = [
  ...basicToolbarItems({ messages: uz, exclude: ['heading1', 'heading2', 'heading3'] }),
  ...advancedItems,
]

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
  taskList: '☑',
  codeBlock: '{ }',
  image: '🖼',
}

/** A preview of each block type inside the menu. */
export const blockTypePreview: Record<string, string> = {
  paragraph: 'text-sm',
  heading1: 'text-lg font-bold',
  heading2: 'text-base font-bold',
  heading3: 'text-sm font-bold',
}

/** Tooltip look, shared by both examples (dark tooltip on light theme and the reverse). */
export const tooltipClass =
  'pointer-events-auto absolute left-1/2 top-full z-20 mt-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-zinc-900 px-2 py-1 text-xs font-medium text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900'
