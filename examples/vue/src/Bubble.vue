<script setup lang="ts">
import type { Editor } from '@mfsv-rte/core'
import uz from '@mfsv-rte/ui/locales/uz'
import { useBubbleMenu, useToolbar } from '@mfsv-rte/vue'
import { bubbleClass, bubbleItems, placeBubble } from 'example-shared/bubble'
import { icons } from 'example-shared/toolbar'
import { onBeforeUnmount, ref, watch } from 'vue'

// Formatting next to the selection. Keyboard: Alt+F10 to enter, Escape to leave.
const props = defineProps<{ editor: Editor }>()
const bubble = useBubbleMenu(props.editor)
const toolbar = useToolbar(props.editor, {
  items: bubbleItems,
  messages: uz,
  label: 'Tanlangan matn',
})
const panel = ref<HTMLElement | null>(null)
let cleanup: (() => void) | undefined

watch(panel, (element) => {
  cleanup?.()
  cleanup = element ? placeBubble(bubble.reference, element) : undefined
})
onBeforeUnmount(() => cleanup?.())

const button =
  'inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 ' +
  'hover:bg-zinc-100 dark:hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-emerald-500 ' +
  'aria-pressed:bg-emerald-50 dark:aria-pressed:bg-emerald-500/20 aria-pressed:text-emerald-800 dark:aria-pressed:text-emerald-300'
</script>

<template>
  <div v-if="bubble.state.value.open" ref="panel" v-bind="bubble.getBubbleProps()" :class="bubbleClass.panel">
    <div v-bind="toolbar.getRootProps()" :class="bubbleClass.toolbar">
      <button v-for="item in toolbar.items" :key="item.id" v-bind="toolbar.getItemProps(item.id)" :class="button">
        {{ icons[item.id] }}
      </button>
    </div>
  </div>
</template>
