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

/** The image dialog's look, shared by both examples. */
export const dialogClass = {
  layer: 'fixed inset-0 z-40 flex items-center justify-center p-4',
  backdrop: 'absolute inset-0 bg-zinc-950/40 backdrop-blur-[1px]',
  panel:
    'relative w-full max-w-md rounded-xl border border-zinc-200 bg-white p-5 text-zinc-900 shadow-xl dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100',
  title: 'text-base font-semibold',
  form: 'mt-4 flex flex-col gap-4',
  label: 'flex flex-col gap-1 text-sm font-medium',
  input:
    'h-9 rounded-md border border-zinc-300 bg-transparent px-2 text-sm font-normal focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:opacity-50 aria-invalid:border-red-500 dark:border-zinc-700 dark:focus:ring-indigo-500/30',
  hint: 'text-xs font-normal text-zinc-500 dark:text-zinc-400',
  check: 'flex items-center gap-2 text-sm',
  error: 'text-sm text-red-600 dark:text-red-400',
  actions: 'mt-2 flex flex-wrap items-center justify-end gap-2',
  secondary:
    'h-9 rounded-md px-3 text-sm text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800',
  primary: 'h-9 rounded-md bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-500',
  // Vue example's emerald theme, written out (Tailwind only generates classes it finds in the source).
  inputEmerald:
    'h-9 rounded-md border border-zinc-300 bg-transparent px-2 text-sm font-normal focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100 disabled:opacity-50 aria-invalid:border-red-500 dark:border-zinc-700 dark:focus:ring-emerald-500/30',
  primaryEmerald:
    'h-9 rounded-md bg-emerald-700 px-4 text-sm font-medium text-white hover:bg-emerald-600',
}
