<script setup lang="ts">
import { activeImageScale, resizeImage } from '@writeon/advanced'
import type { Editor } from '@writeon/core'
import type { MenuItem } from '@writeon/ui'
import { useEditorState, useMenu } from '@writeon/vue'

const props = defineProps<{ editor: Editor }>()

const sizeItems: MenuItem[] = [1, 0.75, 0.5, 0.25].map((scale) => ({
  id: String(scale),
  label: scale === 1 ? 'Original size' : `${scale * 100}%`,
  command: () => resizeImage(scale),
  // The checked choice is the current size; none after a free drag.
  isActive: (editor) => activeImageScale(editor) === scale,
}))

const menu = useMenu(props.editor, {
  items: sizeItems,
  label: 'Image size',
})
// Shown while an image is selected (and loaded: its natural size
// is known).
const canResize = useEditorState(props.editor, () =>
  props.editor.can(resizeImage(1)),
)
</script>

<template>
  <div v-if="canResize" class="relative">
    <button v-bind="menu.getTriggerProps()" class="rounded px-2">Size</button>
    <div
      v-if="menu.state.value.open"
      v-bind="menu.getMenuProps()"
      class="absolute rounded border bg-white shadow"
    >
      <div
        v-for="item in menu.items"
        :key="item.id"
        v-bind="menu.getItemProps(item.id)"
        class="px-3 py-1 aria-checked:font-semibold"
      >
        {{ item.label }}
      </div>
    </div>
  </div>
</template>
