import type { DocJSON } from '@writeon/core'
import { toggleBold } from '@writeon/core/commands'
import { basic } from '@writeon/core/presets'
import {
  EditorContent,
  useEditor,
  useEditorState,
} from '@writeon/react'

// Create the extensions once, outside components.
const extensions = basic()

interface Props {
  initial: DocJSON
  onSave: (doc: DocJSON) => void
}

export function ArticleEditor({ initial, onSave }: Props) {
  const editor = useEditor({
    extensions,
    content: initial,
    label: 'Article text',
    onChange: (editor) => onSave(editor.getJSON()),
  })

  // Re-renders only when this value changes.
  const isBold = useEditorState(editor, (s) => s.marks.has('bold'))

  return (
    <>
      <button
        type="button"
        aria-pressed={isBold}
        onClick={() => editor.run(toggleBold())}
      >
        Bold
      </button>
      <EditorContent editor={editor} className="article-editor" />
    </>
  )
}
