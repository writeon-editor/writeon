<script setup lang="ts">
import { fetchUploader } from '@mfsv-rte/advanced'
import { advancedSchema } from '@mfsv-rte/advanced/schema'
import { basic } from '@mfsv-rte/core/presets'
import '@mfsv-rte/kit/style.css'
import { Advanced, Toolbar } from '@mfsv-rte/kit/vue'
import uz from '@mfsv-rte/ui/locales/uz'
import { EditorContent, useEditor } from '@mfsv-rte/vue'
import { sampleDoc } from 'example-shared/sample-doc'
import { searchPeople } from 'example-shared/suggestions'

// The same editor with the default kit: one CSS file, <Toolbar /> and
// <Advanced /> (loaded on demand), no styling of your own.
const editor = useEditor({
  extensions: [...basic(), advancedSchema()],
  content: sampleDoc,
  label: 'Kit namunasi',
  placeholder: 'Yozishni boshlang… ( / — buyruqlar, @ — odamlar)',
})
// The examples' dev server answers POST /api/upload (see vite-upload.mjs).
const upload = fetchUploader({ url: '/api/upload' })
</script>

<template>
  <section class="mt-12">
    <h2 class="text-lg font-semibold tracking-tight">Default kit</h2>
    <p class="mb-4 mt-1 text-sm text-zinc-600 dark:text-zinc-400">
      <code>@mfsv-rte/kit/style.css</code>, <code>&lt;Toolbar /&gt;</code> va
      <code>&lt;Advanced /&gt;</code> — o‘z stilingiz kerak emas.
    </p>
    <div class="rte-root">
      <Toolbar :editor="editor" :messages="uz" />
      <EditorContent :editor="editor" class="rte-content" />
      <Advanced :editor="editor" :messages="uz" :upload="upload" :mentions="searchPeople" />
    </div>
  </section>
</template>
