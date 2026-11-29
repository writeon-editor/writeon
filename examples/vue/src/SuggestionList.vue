<script setup lang="ts">
import type { UseSuggestionMenuResult } from '@mfsv-rte/vue'
import { placeFloating } from 'example-shared/bubble'
import { suggestionClass } from 'example-shared/suggestions'
import { onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps<{ menu: UseSuggestionMenuResult }>()
const list = ref<HTMLElement | null>(null)
let cleanup: (() => void) | undefined
watch(list, (element) => {
  cleanup?.()
  cleanup = element ? placeFloating(props.menu.reference, element, 'bottom-start') : undefined
})
onBeforeUnmount(() => cleanup?.())
</script>

<template>
  <!-- Always rendered: a live region must exist before it announces. -->
  <div v-bind="menu.getStatusProps()" class="sr-only">{{ menu.state.value.status }}</div>
  <div v-if="menu.state.value.open" ref="list" v-bind="menu.getListboxProps()" :class="suggestionClass.list">
    <div
      v-for="item in menu.state.value.items"
      :key="item.id"
      v-bind="menu.getOptionProps(item.id)"
      :class="suggestionClass.option.replaceAll('indigo', 'emerald')"
    >
      <span>{{ item.label }}</span>
      <span v-if="item.description" :class="suggestionClass.description">{{ item.description }}</span>
    </div>
  </div>
</template>
