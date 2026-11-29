# @mfsv-rte/vue

Vue bindings for [mfsv-rte](../../README.md). Vue 3.3+.

```vue
<script setup lang="ts">
import { EditorContent, useEditor, useEditorState } from '@mfsv-rte/vue'
import { toggleBold } from '@mfsv-rte/core/commands'
import { extensions } from './editor-config' // basic(), defined once

const props = defineProps<{ initial: DocJSON; readonly?: boolean }>()
const emit = defineEmits<{ save: [editor: Editor] }>()

const editor = useEditor({
  extensions,
  content: props.initial,
  label: 'Article text',
  editable: () => !props.readonly,
  onChange: (e) => emit('save', e),
})
const isBold = useEditorState(editor, (s) => s.marks.has('bold'))
</script>

<template>
  <button type="button" :aria-pressed="isBold" @click="editor.run(toggleBold())">Bold</button>
  <EditorContent :editor="editor" class="article-editor" />
</template>
```

- `useEditor(options)` creates the editor in `setup` and destroys it when the component unmounts. `content` and `label` are read once; `editable` can be a ref or getter.
- `useEditorState(editor, selector)` returns a ref that changes only when the selected value changes.
- `<EditorContent>` renders a wrapper `<div>` (your attributes) around the editable `<div>` (owned by the editor).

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
