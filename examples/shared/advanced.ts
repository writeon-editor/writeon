import type { Command, Editor } from '@mfsv-rte/core'
import type { ToolbarItem } from '@mfsv-rte/ui'

type AdvancedModule = typeof import('@mfsv-rte/advanced')

// Loaded on demand: none of this code is in the main bundle until the user asks.
let advanced: AdvancedModule | undefined
const unavailable: Command = () => false

let current: Editor | undefined

/** Load @mfsv-rte/advanced and turn its behaviour on, keeping the document and undo history. */
export async function enableAdvanced(
  editor: Editor,
  onUploadError: (message: string) => void = () => {},
): Promise<void> {
  advanced ??= await import('@mfsv-rte/advanced')
  current = editor
  await editor.enable([
    ...advanced.advanced(),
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

// A toolbar button cannot hold a file input; open a picker on demand.
const pickImage: Command = (_state, dispatch) => {
  if (!advanced || !current) return false
  if (dispatch) {
    const editor = current
    const upload = advanced.uploadImages
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/png,image/jpeg,image/gif,image/webp'
    input.multiple = true
    input.addEventListener('change', () => upload(editor, input.files))
    input.click()
  }
  return true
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
  {
    id: 'image',
    label: 'Rasm qo‘shish',
    group: 'advanced',
    command: () => pickImage,
  },
]

/** Styles for advanced nodes; the library ships none. */
export const advancedContentClass =
  '[&_ul[data-type=taskList]]:list-none [&_ul[data-type=taskList]]:pl-0 ' +
  '[&_li[data-type=taskItem]]:flex [&_li[data-type=taskItem]]:items-start [&_li[data-type=taskItem]]:gap-2 ' +
  '[&_li[data-type=taskItem]>input]:mt-[0.45em] [&_li[data-type=taskItem]>input]:size-4 [&_li[data-type=taskItem]>input]:accent-current ' +
  '[&_li[data-type=taskItem]>div]:flex-1 [&_li[data-type=taskItem]>div>p]:my-0 ' +
  '[&_li[data-type=taskItem][data-checked=true]>div]:text-zinc-400 [&_li[data-type=taskItem][data-checked=true]>div]:line-through ' +
  // Inline-code styling must not reach code inside a code block.
  '[&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-inherit [&_pre_code]:rounded-none ' +
  // Images, the upload placeholder, and a hint on images that still need alt text.
  '[&_img]:rounded-lg [&_img.ProseMirror-selectednode]:outline-2 [&_img.ProseMirror-selectednode]:outline-indigo-500 ' +
  '[&_img[data-alt-missing]]:outline-dashed [&_img[data-alt-missing]]:outline-2 [&_img[data-alt-missing]]:outline-amber-500 ' +
  '[&_[data-rte-upload]]:my-4 [&_[data-rte-upload]]:h-24 [&_[data-rte-upload]]:rounded-lg [&_[data-rte-upload]]:bg-zinc-100 dark:[&_[data-rte-upload]]:bg-zinc-800 ' +
  '[&_[data-rte-upload]]:bg-gradient-to-r [&_[data-rte-upload]]:from-indigo-200 [&_[data-rte-upload]]:to-transparent [&_[data-rte-upload]]:bg-no-repeat ' +
  '[&_[data-rte-upload]]:[background-size:calc(var(--rte-upload-progress)*100%)_100%] [&_[data-rte-upload]]:animate-pulse'
