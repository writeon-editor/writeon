<script setup lang="ts">
import type { DocJSON } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import { toHTML } from '@writeon/html'
import { EditorContent, useEditor } from '@writeon/vue'

const props = defineProps<{ doc: DocJSON }>()
const extensions = basic()

const editor = useEditor({
  extensions,
  content: props.doc,
  label: 'Post',
})

// Rendered on the server: the text is visible before JavaScript
// runs. The editor takes over this element when it mounts.
const html = toHTML(props.doc, { extensions })
</script>

<template>
  <EditorContent :editor="editor" :html="html" />
</template>
