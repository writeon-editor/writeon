<script setup lang="ts">
import { textAlign, textColor } from '@writeon/advanced/formatting'
import { advancedSchema } from '@writeon/advanced/schema'
import { basic } from '@writeon/core/presets'
import '@writeon/kit/style.css'
import { Advanced, Toolbar } from '@writeon/kit/vue'
import uz from '@writeon/ui/locales/uz'
import { EditorContent, useEditor } from '@writeon/vue'

// Colour and alignment, no font menu: fontFamily() is not added.
const editor = useEditor({
  extensions: [
    ...basic(),
    advancedSchema(),
    textColor({
      colors: [
        { id: 'brand', label: 'Qizil', value: '#C00414' },
        { id: 'muted', label: 'Kulrang', value: '#475467' },
      ],
    }),
    textAlign(),
  ],
  label: 'Maqola',
})
</script>

<template>
  <div class="writeon-root">
    <Toolbar :editor="editor" :messages="uz" />
    <EditorContent :editor="editor" class="writeon-content" />
    <Advanced :editor="editor" :messages="uz" />
  </div>
</template>
