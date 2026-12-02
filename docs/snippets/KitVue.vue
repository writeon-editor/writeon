<script setup lang="ts">
import { advancedSchema } from '@writeon/advanced/schema'
import { basic } from '@writeon/core/presets'
import '@writeon/kit/style.css'
import { Advanced, Toolbar } from '@writeon/kit/vue'
import uz from '@writeon/ui/locales/uz'
import { EditorContent, useEditor } from '@writeon/vue'

const editor = useEditor({
  extensions: [...basic(), advancedSchema()],
  label: 'Xabar',
})
</script>

<template>
  <div class="writeon-root">
    <!-- Buttons, menus and announcements in Uzbek. -->
    <Toolbar :editor="editor" :messages="uz" />
    <EditorContent :editor="editor" class="writeon-content" />
    <Advanced :editor="editor" :messages="uz" />
  </div>
</template>
