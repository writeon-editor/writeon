import type { DocJSON } from '@mfsv-rte/core'
import { toggleBold } from '@mfsv-rte/core/commands'
import { basic } from '@mfsv-rte/core/presets'
import { EditorContent, useEditor, useEditorState } from '@mfsv-rte/react'

const extensions = basic() // create once, outside components

export function ArticleEditor(props: { initial: DocJSON; onSave: (doc: DocJSON) => void }) {
  const editor = useEditor({
    extensions,
    content: props.initial,
    label: 'Article text',
    onChange: (editor) => props.onSave(editor.getJSON()),
  })
  const isBold = useEditorState(editor, (s) => s.marks.has('bold'))

  return (
    <>
      <button type="button" aria-pressed={isBold} onClick={() => editor.run(toggleBold())}>
        Bold
      </button>
      <EditorContent editor={editor} className="article-editor" />
    </>
  )
}
