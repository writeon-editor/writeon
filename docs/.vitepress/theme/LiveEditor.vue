<script setup lang="ts">
import { advancedSchema } from '@mfsv-rte/advanced/schema'
import type { DocJSON } from '@mfsv-rte/core'
import { basic } from '@mfsv-rte/core/presets'
import '@mfsv-rte/kit/style.css'
import { Advanced, Toolbar } from '@mfsv-rte/kit/vue'
import { EditorContent, useEditor } from '@mfsv-rte/vue'
import { useData } from 'vitepress'
import { ref } from 'vue'

const { isDark } = useData()

const content: DocJSON = {
  type: 'doc',
  schemaVersion: 1,
  content: [
    {
      type: 'heading',
      attrs: { level: 2 },
      content: [{ type: 'text', text: 'Try it' }],
    },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Select text for the ' },
        { type: 'text', marks: [{ type: 'bold' }], text: 'bubble' },
        { type: 'text', text: ', type ' },
        { type: 'text', marks: [{ type: 'code' }], text: '/' },
        { type: 'text', text: ' for commands or ' },
        { type: 'text', marks: [{ type: 'code' }], text: '@' },
        { type: 'text', text: ' to mention someone.' },
      ],
    },
    {
      type: 'bulletList',
      content: [
        {
          type: 'listItem',
          content: [
            {
              type: 'paragraph',
              content: [{ type: 'text', text: 'Markdown shortcuts work: "## ", "- ", "**bold**"' }],
            },
          ],
        },
        {
          type: 'listItem',
          content: [
            {
              type: 'paragraph',
              content: [{ type: 'text', text: 'Alt+F10 moves to the bubble, Escape comes back' }],
            },
          ],
        },
      ],
    },
  ],
}

const people = [
  { id: 'u1', label: 'Ada Lovelace', description: 'Mathematician' },
  { id: 'u2', label: 'Alan Turing', description: 'Computer scientist' },
  { id: 'u3', label: 'Grace Hopper', description: 'Rear admiral' },
  { id: 'u4', label: 'Margaret Hamilton', description: 'Software engineer' },
]
const mentions = (query: string) =>
  people.filter((p) =>
    p.label
      .toLowerCase()
      .split(' ')
      .some((w) => w.startsWith(query.toLowerCase())),
  )

const json = ref('')
const editor = useEditor({
  extensions: [...basic(), advancedSchema()],
  content,
  label: 'Demo text',
  placeholder: 'Write something…',
  onChange: (e) => {
    json.value = JSON.stringify(e.getJSON(), null, 2)
  },
})
json.value = JSON.stringify(editor.getJSON(), null, 2)
</script>

<template>
  <div class="live-editor vp-raw">
    <div class="rte-root" :data-theme="isDark ? 'dark' : 'light'">
      <Toolbar :editor="editor" />
      <EditorContent :editor="editor" class="rte-content" />
      <Advanced :editor="editor" :mentions="mentions" />
    </div>
    <details class="live-editor-json">
      <summary>Document JSON (what you store)</summary>
      <pre><code>{{ json }}</code></pre>
    </details>
  </div>
</template>

<style scoped>
.live-editor {
  margin: 24px 0;
}
.live-editor-json {
  margin-top: 8px;
  font-size: 13px;
}
.live-editor-json pre {
  max-height: 320px;
  overflow: auto;
}
</style>
