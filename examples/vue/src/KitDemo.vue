<script setup lang="ts">
import { basic } from '@mfsv-rte/core/presets'
import '@mfsv-rte/kit/style.css'
import { Toolbar } from '@mfsv-rte/kit/vue'
import uz from '@mfsv-rte/ui/locales/uz'
import { EditorContent, useEditor } from '@mfsv-rte/vue'
import { sampleDoc } from 'example-shared/sample-doc'

// The same editor with the default kit: one CSS file and <Toolbar />, no styling of your own.
const editor = useEditor({
  extensions: basic(),
  content: sampleDoc,
  label: 'Kit namunasi',
  placeholder: 'Yozishni boshlang…',
})
</script>

<template>
  <section class="mt-12">
    <h2 class="text-lg font-semibold tracking-tight">Default kit</h2>
    <p class="mb-4 mt-1 text-sm text-zinc-600 dark:text-zinc-400">
      <code>@mfsv-rte/kit/style.css</code> va <code>&lt;Toolbar /&gt;</code> — o‘z stilingiz kerak emas.
    </p>
    <div class="rte-root">
      <Toolbar :editor="editor" :messages="uz" />
      <EditorContent :editor="editor" class="rte-content" />
    </div>
  </section>
</template>
