<script setup lang="ts">
import type { Editor } from '@mfsv-rte/core'
import uz from '@mfsv-rte/ui/locales/uz'
import { useLinkPopover, useToolbar } from '@mfsv-rte/vue'
import { icons, toolbarItems } from 'example-shared/toolbar'

const props = defineProps<{ editor: Editor }>()
const toolbar = useToolbar(props.editor, { items: toolbarItems, messages: uz })
const link = useLinkPopover(props.editor, { messages: uz })

const button =
  'inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 ' +
  'hover:bg-zinc-100 dark:hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-emerald-500 ' +
  'aria-pressed:bg-emerald-50 dark:aria-pressed:bg-emerald-500/20 aria-pressed:text-emerald-700 dark:aria-pressed:text-emerald-300 disabled:opacity-40 disabled:hover:bg-transparent'
const separator = 'mx-1 h-5 w-px bg-zinc-200 dark:bg-zinc-700'
</script>

<template>
  <div class="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/40">
    <div v-bind="toolbar.getRootProps()" class="flex flex-wrap items-center gap-1 px-2 py-1.5">
      <template v-for="(item, i) in toolbar.items" :key="item.id">
        <span v-if="i > 0 && item.group !== toolbar.items[i - 1]?.group" aria-hidden="true" :class="separator" />
        <button v-bind="toolbar.getItemProps(item.id)" :class="button">{{ icons[item.id] }}</button>
      </template>
      <span aria-hidden="true" :class="separator" />
      <button v-bind="toolbar.getCustomItemProps('link', link.getTriggerProps())" :class="button">🔗</button>
    </div>

    <form
      v-if="link.state.value.open"
      v-bind="link.getFormProps()"
      class="flex flex-wrap items-center gap-2 border-t border-zinc-200 dark:border-zinc-800 px-3 py-2"
    >
      <input
        v-bind="link.getInputProps()"
        class="h-8 min-w-64 flex-1 rounded-md border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-950 px-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100 dark:focus:ring-emerald-500/30"
      />
      <button type="submit" class="h-8 rounded-md bg-emerald-600 px-3 text-sm font-medium text-white hover:bg-emerald-500">
        {{ uz.linkApply }}
      </button>
      <button
        v-bind="link.getRemoveProps()"
        class="h-8 rounded-md px-3 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
      >
        {{ uz.linkRemove }}
      </button>
      <p v-bind="link.getErrorProps()" class="w-full text-sm text-red-600 dark:text-red-400">{{ link.state.value.error }}</p>
    </form>
  </div>
</template>
