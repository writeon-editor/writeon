<script setup lang="ts">
import { type DocJSON, debounce, type Editor } from '@mfsv-rte/core'
import { basic } from '@mfsv-rte/core/presets'
import { toSafeHTML, validate } from '@mfsv-rte/server'
import { EditorContent, useEditor } from '@mfsv-rte/vue'
import { sampleDoc } from 'example-shared/sample-doc'
import { computed, ref, shallowRef } from 'vue'
import Panel from './Panel.vue'
import Toolbar from './Toolbar.vue'

// Define extensions once (the server would import the same list).
const extensions = basic()

const doc = shallowRef<DocJSON>(sampleDoc)
const readOnly = ref(false)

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
const json = computed(() => JSON.stringify(doc.value, null, 2))
</script>

<template>
  <main class="mx-auto max-w-5xl px-4 py-10">
    <header class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="text-sm font-medium text-emerald-600">Vue + Tailwind</p>
        <h1 class="text-2xl font-semibold tracking-tight">mfsv-rte playground</h1>
      </div>
      <label class="flex items-center gap-2 text-sm text-zinc-600">
        <input v-model="readOnly" type="checkbox" class="size-4 accent-emerald-600" />
        Faqat o‘qish
      </label>
    </header>

    <section
      class="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm focus-within:border-emerald-400 focus-within:ring-4 focus-within:ring-emerald-100"
    >
      <Toolbar :editor="editor" />
      <EditorContent
        :editor="editor"
        class="prose prose-zinc max-w-none px-6 py-5 prose-headings:tracking-tight prose-a:text-emerald-700 prose-code:rounded prose-code:bg-zinc-100 prose-code:px-1.5 prose-code:py-0.5 prose-code:font-normal prose-code:before:content-none prose-code:after:content-none [&_.ProseMirror]:min-h-64 [&_.ProseMirror]:outline-none"
      />
    </section>

    <div class="mt-6 grid gap-4 md:grid-cols-2">
      <Panel title="DocJSON — bazaga saqlanadi" :text="json" />
      <Panel title="toSafeHTML — serverda tozalangan" :text="html" />
    </div>
  </main>
</template>
