import type { Command, Editor } from '@writeon/core'
import type { MenuItem, ToolbarItem } from '@writeon/ui'

type AdvancedModule = typeof import('@writeon/advanced')

// Loaded on demand: none of this code is in the main bundle until the user asks.
let advanced: AdvancedModule | undefined
const unavailable: Command = () => false

/** Load @writeon/advanced and turn its behaviour on, keeping the document and undo history. */
export async function enableAdvanced(
  editor: Editor,
  onUploadError: (message: string) => void = () => {},
): Promise<void> {
  advanced ??= await import('@writeon/advanced')
  await editor.extend([
    ...advanced.advanced(),
    // A handle at the corner of the selected image: drag it to resize.
    advanced.imageResize(),
    advanced.imageUpload({
      // The examples' dev server answers POST /api/upload (see vite-upload.mjs).
      upload: advanced.fetchUploader({ url: '/api/upload' }),
      label: 'Rasm yuklanmoqda',
      onError: (error) =>
        onUploadError(
          error.code === 'type'
            ? `"${error.file.name}": faqat PNG, JPEG, GIF yoki WebP`
            : error.code === 'size'
              ? `"${error.file.name}": 10 MB dan katta`
              : `"${error.file.name}" yuklanmadi`,
        ),
    }),
  ])
}

/** The loaded advanced module, or undefined before advanced mode is on. */
export const loadedAdvanced = (): AdvancedModule | undefined => advanced

/** Open a file picker and upload the chosen images. Needs advanced mode (imageUpload). */
export function pickImageFile(editor: Editor): void {
  if (!advanced) return
  const upload = advanced.uploadImages
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/png,image/jpeg,image/gif,image/webp'
  input.multiple = true
  input.addEventListener('change', () => upload(editor, input.files))
  input.click()
}

/** Toolbar buttons for advanced commands. They stay disabled until advanced mode is on. */
export const advancedItems: ToolbarItem[] = [
  {
    id: 'taskList',
    label: 'Vazifalar ro‘yxati',
    group: 'advanced',
    shortcut: 'Mod-Shift-9',
    command: () => advanced?.toggleTaskList() ?? unavailable,
    isActive: (editor) => editor.isActive('taskList'),
  },
  {
    id: 'codeBlock',
    label: 'Kod bloki',
    group: 'advanced',
    shortcut: 'Mod-Alt-c',
    command: () => advanced?.toggleCodeBlock() ?? unavailable,
    isActive: (editor) => editor.isActive('codeBlock'),
  },
]

type CommandName =
  | 'insertTable'
  | 'addRowBefore'
  | 'addRowAfter'
  | 'addColumnBefore'
  | 'addColumnAfter'
  | 'toggleHeaderRow'
  | 'mergeCells'
  | 'splitCell'
  | 'deleteRow'
  | 'deleteColumn'
  | 'deleteTable'

const tableAction = (id: CommandName, label: string): MenuItem => ({
  id,
  label,
  // Disabled (editor.can() is false) until advanced mode is loaded, or outside a table.
  command: () => advanced?.[id]() ?? unavailable,
})

/** Actions for the table menu (a WAI-ARIA menu of menuitems). */
export const tableMenuItems: MenuItem[] = [
  tableAction('insertTable', 'Jadval qo‘shish (3×3)'),
  tableAction('addRowBefore', 'Yuqoriga qator qo‘shish'),
  tableAction('addRowAfter', 'Pastga qator qo‘shish'),
  tableAction('addColumnBefore', 'Chapga ustun qo‘shish'),
  tableAction('addColumnAfter', 'O‘ngga ustun qo‘shish'),
  tableAction('toggleHeaderRow', 'Sarlavha qatori'),
  tableAction('mergeCells', 'Kataklarni birlashtirish'),
  tableAction('splitCell', 'Katakni ajratish'),
  tableAction('deleteRow', 'Qatorni o‘chirish'),
  tableAction('deleteColumn', 'Ustunni o‘chirish'),
  tableAction('deleteTable', 'Jadvalni o‘chirish'),
]

/** Styles for advanced nodes; the library ships none. */
export const advancedContentClass =
  'example-advanced [&_ul[data-type=taskList]]:list-none [&_ul[data-type=taskList]]:pl-0 ' +
  '[&_li[data-type=taskItem]]:flex [&_li[data-type=taskItem]]:items-start [&_li[data-type=taskItem]]:gap-2 ' +
  '[&_li[data-type=taskItem]>input]:mt-[0.45em] [&_li[data-type=taskItem]>input]:size-4 [&_li[data-type=taskItem]>input]:accent-current ' +
  '[&_li[data-type=taskItem]>div]:flex-1 [&_li[data-type=taskItem]>div>p]:my-0 ' +
  '[&_li[data-type=taskItem][data-checked=true]>div]:text-zinc-400 [&_li[data-type=taskItem][data-checked=true]>div]:line-through ' +
  // Inline-code styling must not reach code inside a code block.
  '[&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-inherit [&_pre_code]:rounded-none ' +
  // Images, the upload placeholder, and a hint on images that still need alt text.
  '[&_img]:rounded-lg [&_img.ProseMirror-selectednode]:outline-2 [&_img.ProseMirror-selectednode]:outline-indigo-500 ' +
  '[&_img[data-alt-missing]]:outline-dashed [&_img[data-alt-missing]]:outline-2 [&_img[data-alt-missing]]:outline-amber-500 ' +
  '[&_.ProseMirror-selectednode>img]:outline-2 [&_.ProseMirror-selectednode>img]:outline-indigo-500 ' +
  '[&_[data-writeon-upload]]:my-4 [&_[data-writeon-upload]]:h-24 [&_[data-writeon-upload]]:rounded-lg [&_[data-writeon-upload]]:bg-zinc-100 dark:[&_[data-writeon-upload]]:bg-zinc-800 ' +
  '[&_[data-writeon-upload]]:bg-gradient-to-r [&_[data-writeon-upload]]:from-indigo-200 [&_[data-writeon-upload]]:to-transparent [&_[data-writeon-upload]]:bg-no-repeat ' +
  '[&_[data-writeon-upload]]:[background-size:calc(var(--writeon-upload-progress)*100%)_100%] [&_[data-writeon-upload]]:animate-pulse ' +
  // Tables: borders, compact cells, and the cell selection prosemirror-tables marks with .selectedCell.
  '[&_table]:w-full [&_table]:border-collapse [&_td]:border [&_th]:border [&_td]:border-zinc-300 [&_th]:border-zinc-300 dark:[&_td]:border-zinc-700 dark:[&_th]:border-zinc-700 ' +
  '[&_td]:px-2 [&_th]:px-2 [&_td]:align-top [&_th]:bg-zinc-50 dark:[&_th]:bg-zinc-800/60 [&_td>p]:my-1 [&_th>p]:my-1 ' +
  '[&_.selectedCell]:bg-indigo-100 dark:[&_.selectedCell]:bg-indigo-500/25 ' +
  // Mentions.
  '[&_[data-type=mention]]:rounded [&_[data-type=mention]]:bg-indigo-50 [&_[data-type=mention]]:px-1 [&_[data-type=mention]]:font-medium [&_[data-type=mention]]:text-indigo-700 dark:[&_[data-type=mention]]:bg-indigo-500/20 dark:[&_[data-type=mention]]:text-indigo-300'
