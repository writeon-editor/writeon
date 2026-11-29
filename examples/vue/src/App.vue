<script setup lang="ts">
import { advancedSchema } from '@mfsv-rte/advanced/schema'
import { type DocJSON, debounce, type Editor } from '@mfsv-rte/core'
import { basic } from '@mfsv-rte/core/presets'
import { fromHTML, officePaste } from '@mfsv-rte/html'
import { markdownPaste } from '@mfsv-rte/markdown/paste'
import { toSafeHTML, validate } from '@mfsv-rte/server'
import { EditorContent, useEditor } from '@mfsv-rte/vue'
import { advancedContentClass, enableAdvanced } from 'example-shared/advanced'
import { sampleDoc, sampleImportHTML } from 'example-shared/sample-doc'
import { computed, onMounted, ref, shallowRef } from 'vue'
import Bubble from './Bubble.vue'
import KitDemo from './KitDemo.vue'
import Panel from './Panel.vue'
import Suggestions from './Suggestions.vue'
import ThemeSwitch from './ThemeSwitch.vue'
import Toolbar from './Toolbar.vue'

// Define extensions once (the server would import the same list).
// advancedSchema() is tiny and always loaded; the advanced behaviour loads on demand.
const extensions = [...basic(), advancedSchema(), officePaste(), markdownPaste()]

const doc = shallowRef<DocJSON>(sampleDoc)
const readOnly = ref(false)
const advancedMode = ref<'off' | 'loading' | 'on'>('off')
const uploadError = ref('')
async function turnOnAdvanced(): Promise<void> {
  advancedMode.value = 'loading'
  await enableAdvanced(editor, (message) => {
    uploadError.value = message
  })
  advancedMode.value = 'on'
}
const importHTML = ref(sampleImportHTML)
const loadHTML = (): void => editor.setContent(fromHTML(importHTML.value, { extensions }))

const editor = useEditor({
  extensions,
  content: sampleDoc,
  label: 'Maqola matni',
  placeholder: 'Yozishni boshlang…',
  editable: () => !readOnly.value,
  onChange: debounce((e: Editor) => {
    doc.value = e.getJSON()
  }, 250),
})

// What the backend would do: validate, then render safe HTML.
const html = computed(() => {
  const result = validate(doc.value, { extensions })
  return result.ok ? toSafeHTML(result.doc, { extensions }) : `Xato: ${result.errors[0]?.message}`
})
// Markdown is a separate package, loaded only when needed.
const toMarkdown = shallowRef<typeof import('@mfsv-rte/markdown').toMarkdown>()
onMounted(async () => {
  toMarkdown.value = (await import('@mfsv-rte/markdown')).toMarkdown
})
const markdown = computed(() =>
  toMarkdown.value ? toMarkdown.value(doc.value, { extensions }) : 'Yuklanmoqda…',
)
const json = computed(() => JSON.stringify(doc.value, null, 2))
</script>

<template>
  <main class="mx-auto max-w-5xl px-4 py-10">
    <header class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="text-sm font-medium text-emerald-600 dark:text-emerald-400">Vue + Tailwind</p>
        <h1 class="text-2xl font-semibold tracking-tight">mfsv-rte playground</h1>
      </div>
      <div class="flex flex-wrap items-center gap-4">
        <ThemeSwitch />
        <button
          type="button"
          :disabled="advancedMode !== 'off'"
          :aria-pressed="advancedMode === 'on'"
          class="h-8 rounded-md border border-zinc-300 px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-60 aria-pressed:border-emerald-600 aria-pressed:bg-emerald-50 aria-pressed:text-emerald-800 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:aria-pressed:bg-emerald-500/20 dark:aria-pressed:text-emerald-300"
          @click="turnOnAdvanced"
        >
          {{ advancedMode === 'on' ? 'Advanced yoqilgan' : advancedMode === 'loading' ? 'Yuklanmoqda…' : 'Advanced rejimni yoqish' }}
        </button>
        <label class="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
        <input v-model="readOnly" type="checkbox" class="size-4 accent-emerald-600" />
        Faqat o‘qish
        </label>
      </div>
    </header>

    <section
      class="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm focus-within:border-emerald-400 dark:focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-100 dark:focus-within:ring-emerald-500/20"
    >
      <Toolbar :editor="editor" :can-upload="advancedMode === 'on'" />
      <Bubble :editor="editor" />
      <Suggestions :editor="editor" />
      <EditorContent
        :editor="editor"
        :class="advancedContentClass"
        class="prose prose-zinc dark:prose-invert max-w-none px-6 py-5 prose-headings:tracking-tight prose-a:text-emerald-700 dark:prose-a:text-emerald-400 prose-code:rounded prose-code:bg-zinc-100 dark:prose-code:bg-zinc-800 prose-code:px-1.5 prose-code:py-0.5 prose-code:font-normal prose-code:before:content-none prose-code:after:content-none [&_.ProseMirror]:min-h-64 [&_.ProseMirror]:outline-none"
      />
    </section>
    <p role="alert" class="mt-2 min-h-5 text-sm text-red-600 dark:text-red-400">{{ uploadError }}</p>

    <section class="mt-6 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
      <h2 class="border-b border-zinc-200 dark:border-zinc-800 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        <label for="import-html">fromHTML — HTML import (xavfli qismlar tashlanadi)</label>
      </h2>
      <div class="flex flex-col gap-3 p-4">
        <textarea
          id="import-html"
          v-model="importHTML"
          rows="6"
          spellcheck="false"
          class="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-transparent p-2 font-mono text-xs focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100 dark:focus:ring-emerald-500/30"
        />
        <button
          type="button"
          class="self-start h-8 rounded-md bg-emerald-700 px-3 text-sm font-medium text-white hover:bg-emerald-600"
          @click="loadHTML"
        >
          Editorga yuklash
        </button>
      </div>
    </section>

    <div class="mt-6 grid gap-4 md:grid-cols-2">
      <Panel title="DocJSON — bazaga saqlanadi" :text="json" />
      <Panel title="toSafeHTML — serverda tozalangan" :text="html" />
      <Panel title="toMarkdown — lazy yuklangan" :text="markdown" />
    </div>
    <KitDemo />
  </main>
</template>
