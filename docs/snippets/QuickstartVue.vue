<script setup lang="ts">
import type { DocJSON } from '@mfsv-rte/core'
import { toggleBold } from '@mfsv-rte/core/commands'
import { basic } from '@mfsv-rte/core/presets'
import { EditorContent, useEditor, useEditorState } from '@mfsv-rte/vue'

const props = defineProps<{ initial: DocJSON }>()
const emit = defineEmits<{ save: [doc: DocJSON] }>()

const editor = useEditor({
  extensions: basic(),
  content: props.initial,
  label: 'Article text',
  onChange: (editor) => emit('save', editor.getJSON()),
})

// Updates only when this value changes.
const isBold = useEditorState(editor, (s) => s.marks.has('bold'))
</script>

<template>
  <button
    type="button"
    :aria-pressed="isBold"
    @click="editor.run(toggleBold())"
  >
    Bold
  </button>
  <EditorContent :editor="editor" class="article-editor" />
</template>
