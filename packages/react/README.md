# @mfsv-rte/react

React bindings for [mfsv-rte](../../README.md). React 18+.

```tsx
import { EditorContent, useEditor, useEditorState } from '@mfsv-rte/react'
import { toggleBold } from '@mfsv-rte/core/commands'
import { basic } from '@mfsv-rte/core/presets'

const extensions = basic() // define once, outside components

export function ArticleEditor({ initial, onSave }) {
  const editor = useEditor({
    extensions,
    content: initial,
    label: 'Article text',
    onChange: onSave,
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
```

- `useEditor(options)` creates the editor once and destroys it on unmount (StrictMode-safe). `content` and `label` are read once; `editable` and the callbacks follow the latest props.
- `useEditorState(editor, selector)` re-renders only when the selected value changes.
- `<EditorContent>` renders a wrapper `<div>` (your props) around the editable `<div>` (owned by the editor).

## Required CSS

The library ships no styles, but ProseMirror needs this rule to keep spaces and line breaks:

```css
.ProseMirror {
  white-space: pre-wrap;
  word-wrap: break-word;
}
```

## Documentation

- Guide, recipes and API reference: the mfsv-rte documentation site.
- **For AI coding assistants:** the whole documentation for this version is installed with the
  package, in `node_modules/@mfsv-rte/core/llms-full.txt` (index: `llms.txt` next to it). Read it
  before writing editor code instead of guessing the API.
