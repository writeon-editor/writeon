<script setup lang="ts">
import { advancedSchema } from '@writeon/advanced/schema'
import type { DocJSON } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import '@writeon/kit/style.css'
import { Advanced, Toolbar } from '@writeon/kit/vue'
import { en, type Messages } from '@writeon/ui'
import ru from '@writeon/ui/locales/ru'
import uz from '@writeon/ui/locales/uz'
import { EditorContent, useEditor } from '@writeon/vue'
import { useData } from 'vitepress'
import { ref } from 'vue'

/** `compact`: the home page hero version, without the document JSON. */
const { compact = false } = defineProps<{ compact?: boolean }>()

const { isDark, lang } = useData()

type Lang = 'en' | 'uz' | 'ru'
const current: Lang = lang.value === 'uz' || lang.value === 'ru' ? lang.value : 'en'

interface DemoText {
  messages: Messages
  heading: string
  intro: [string, string, string, string, string]
  shortcuts: string
  keyboard: string
  label: string
  placeholder: string
  json: string
}

const demo: Record<Lang, DemoText> = {
  en: {
    messages: en,
    heading: 'Try it',
    intro: [
      'Select text for the ',
      'bubble',
      ', type ',
      ' for commands or ',
      ' to mention someone.',
    ],
    shortcuts: 'Markdown shortcuts work: "## ", "- ", "**bold**"',
    keyboard: 'Alt+F10 moves to the bubble, Escape comes back',
    label: 'Demo text',
    placeholder: 'Write something…',
    json: 'Document JSON (what you store)',
  },
  uz: {
    messages: uz,
    heading: "Sinab ko'ring",
    intro: [
      'Matnni belgilasangiz ',
      'bubble',
      ' chiqadi; buyruqlar uchun ',
      ', kimnidir eslatish uchun ',
      ' yozing.',
    ],
    shortcuts: 'Markdown qisqartmalari ishlaydi: "## ", "- ", "**qalin**"',
    keyboard: "Alt+F10 bubble'ga o'tadi, Escape qaytaradi",
    label: 'Demo matn',
    placeholder: 'Biror narsa yozing…',
    json: 'Hujjat JSON (saqlanadigan narsa)',
  },
  ru: {
    messages: ru,
    heading: 'Попробуйте',
    intro: [
      'Выделите текст, чтобы появился ',
      'bubble',
      '; наберите ',
      ' для команд или ',
      ', чтобы упомянуть человека.',
    ],
    shortcuts: 'Работают сокращения Markdown: "## ", "- ", "**жирный**"',
    keyboard: 'Alt+F10 переходит в bubble, Escape возвращает обратно',
    label: 'Демо-текст',
    placeholder: 'Напишите что-нибудь…',
    json: 'JSON документа (то, что вы сохраняете)',
  },
}
const t = demo[current]

const content: DocJSON = {
  type: 'doc',
  schemaVersion: 1,
  content: [
    {
      type: 'heading',
      attrs: { level: 2 },
      content: [{ type: 'text', text: t.heading }],
    },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: t.intro[0] },
        { type: 'text', marks: [{ type: 'bold' }], text: t.intro[1] },
        { type: 'text', text: t.intro[2] },
        { type: 'text', marks: [{ type: 'code' }], text: '/' },
        { type: 'text', text: t.intro[3] },
        { type: 'text', marks: [{ type: 'code' }], text: '@' },
        { type: 'text', text: t.intro[4] },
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
              content: [{ type: 'text', text: t.shortcuts }],
            },
          ],
        },
        {
          type: 'listItem',
          content: [
            {
              type: 'paragraph',
              content: [{ type: 'text', text: t.keyboard }],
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
  label: t.label,
  placeholder: t.placeholder,
  onChange: (e) => {
    json.value = JSON.stringify(e.getJSON(), null, 2)
  },
})
json.value = JSON.stringify(editor.getJSON(), null, 2)
</script>

<template>
  <div class="live-editor vp-raw" :class="{ 'live-editor-compact': compact }">
    <div class="writeon-root" :data-theme="isDark ? 'dark' : 'light'">
      <Toolbar :editor="editor" :messages="t.messages" />
      <EditorContent :editor="editor" class="writeon-content" />
      <Advanced :editor="editor" :mentions="mentions" :messages="t.messages" />
    </div>
    <details v-if="!compact" class="live-editor-json">
      <summary>{{ t.json }}</summary>
      <pre><code>{{ json }}</code></pre>
    </details>
  </div>
</template>

<style scoped>
.live-editor {
  margin: 24px 0;
}
.live-editor-compact {
  margin: 0;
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
