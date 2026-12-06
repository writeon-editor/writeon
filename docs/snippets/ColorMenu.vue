<script setup lang="ts">
import {
  activeTextColor,
  setTextColor,
  textColors,
} from '@writeon/advanced/formatting'
import type { Editor } from '@writeon/core'
import type { MenuItem } from '@writeon/ui'
import { useEditorState, useMenu } from '@writeon/vue'
import { computed } from 'vue'

const props = defineProps<{ editor: Editor }>()

// The palette comes from textColor() in the editor's extensions,
// so the menu and the documents always agree.
const items: MenuItem[] = [
  {
    id: 'default',
    label: 'Default',
    command: () => setTextColor(null),
    isActive: (e) => activeTextColor(e) === null,
  },
  ...textColors(props.editor).map((color) => ({
    id: color.id,
    label: color.label,
    command: () => setTextColor(color.id),
    isActive: (e: Editor) => activeTextColor(e) === color.id,
  })),
]

// Items are read once: build them from the editor you pass.
const menu = useMenu(props.editor, { items, label: 'Text color' })
// Updates when the colour at the selection changes.
const current = useEditorState(props.editor, () =>
  activeTextColor(props.editor),
)
const swatch = computed(
  () =>
    textColors(props.editor).find((color) => color.id === current.value)
      ?.value ?? 'transparent',
)
</script>

<template>
  <div class="relative">
    <button v-bind="menu.getTriggerProps()" class="rounded px-2">
      A <span :style="{ background: swatch }" class="inline-block size-3" />
    </button>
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
