<script setup lang="ts">
import type { Editor } from '@writeon/core'
import { basicToolbarItems } from '@writeon/ui'
import { useToolbar } from '@writeon/vue'

const props = defineProps<{ editor: Editor }>()

// All the basic buttons, without underline.
const items = basicToolbarItems({ exclude: ['underline'] })
const toolbar = useToolbar(props.editor, { items })
</script>

<!-- The prop getters bring the ARIA and keyboard support; the classes are yours (Tailwind here). -->
<template>
  <div v-bind="toolbar.getRootProps()" class="flex gap-1">
    <button
      v-for="item in toolbar.items"
      :key="item.id"
      v-bind="toolbar.getItemProps(item.id)"
      class="rounded px-2 aria-pressed:bg-indigo-100"
    >
      {{ item.label }}
    </button>
  </div>
</template>
