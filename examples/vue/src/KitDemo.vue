<script setup lang="ts">
import { fetchUploader } from '@writeon/advanced'
import { advancedSchema } from '@writeon/advanced/schema'
import { video } from '@writeon/advanced/video'
import { basic } from '@writeon/core/presets'
import '@writeon/kit/style.css'
import { Advanced, Toolbar } from '@writeon/kit/vue'
import uz from '@writeon/ui/locales/uz'
import { EditorContent, useEditor } from '@writeon/vue'
import { kitFormatting } from 'example-shared/kit-formatting'
import { sampleDoc } from 'example-shared/sample-doc'
import { searchPeople } from 'example-shared/suggestions'

// The same editor with the default kit: one CSS file, <Toolbar /> and
// <Advanced /> (loaded on demand), no styling of your own.
const editor = useEditor({
  // Font, colour and alignment menus come with their extensions.
  extensions: [...basic(), advancedSchema(), ...kitFormatting, video()],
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
      <code>@writeon/kit/style.css</code>, <code>&lt;Toolbar /&gt;</code> va
      <code>&lt;Advanced /&gt;</code> — o‘z stilingiz kerak emas.
    </p>
    <div class="writeon-root">
      <Toolbar :editor="editor" :messages="uz" />
      <EditorContent :editor="editor" class="writeon-content" />
      <Advanced :editor="editor" :messages="uz" :upload="upload" :mentions="searchPeople" />
    </div>
  </section>
</template>
