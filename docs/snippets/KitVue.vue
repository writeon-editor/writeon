<script setup lang="ts">
import { advancedSchema } from '@mfsv-rte/advanced/schema'
import { basic } from '@mfsv-rte/core/presets'
import '@mfsv-rte/kit/style.css'
import { Advanced, Toolbar } from '@mfsv-rte/kit/vue'
import uz from '@mfsv-rte/ui/locales/uz'
import { EditorContent, useEditor } from '@mfsv-rte/vue'

const editor = useEditor({
  extensions: [...basic(), advancedSchema()],
  label: 'Xabar',
})
</script>

<template>
  <div class="rte-root">
    <!-- Buttons, menus and announcements in Uzbek. -->
    <Toolbar :editor="editor" :messages="uz" />
    <EditorContent :editor="editor" class="rte-content" />
    <Advanced :editor="editor" :messages="uz" />
  </div>
</template>
