<script setup lang="ts">
import type { DocJSON } from '@mfsv-rte/core'
import { basic } from '@mfsv-rte/core/presets'
import { toHTML } from '@mfsv-rte/html'
import { EditorContent, useEditor } from '@mfsv-rte/vue'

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
