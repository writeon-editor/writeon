<script setup lang="ts">
import type { Editor } from '@mfsv-rte/core'
import { setLink, unsetLink } from '@mfsv-rte/core/commands'
import { useEditorState } from '@mfsv-rte/vue'
import {
  handleToolbarKeys,
  readToolbarState,
  sameToolbarState,
  toolbarGroups,
} from 'example-shared/toolbar'
import { ref } from 'vue'

const props = defineProps<{ editor: Editor }>()
const state = useEditorState(props.editor, () => readToolbarState(props.editor), sameToolbarState)

const linkOpen = ref(false)
const href = ref('')
const error = ref('')

const firstId = toolbarGroups[0]?.[0]?.id

function openLink() {
  href.value = state.value.link ?? 'https://'
  error.value = ''
  linkOpen.value = !linkOpen.value
}
function applyLink() {
  if (!props.editor.run(setLink({ href: href.value }))) {
    error.value = 'Bu havolaga ruxsat yo‘q (faqat http, https, mailto, tel).'
    return
  }
  linkOpen.value = false
  props.editor.focus()
}
function removeLink() {
  props.editor.run(unsetLink())
  linkOpen.value = false
  props.editor.focus()
}
function closeLink() {
  linkOpen.value = false
  props.editor.focus()
}

const button =
  'inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 ' +
  'hover:bg-zinc-100 dark:hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-emerald-500 ' +
  'aria-pressed:bg-emerald-50 dark:aria-pressed:bg-emerald-500/20 aria-pressed:text-emerald-700 dark:aria-pressed:text-emerald-300 disabled:opacity-40 disabled:hover:bg-transparent'
</script>

<template>
  <div class="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/40">
    <div
      role="toolbar"
      aria-label="Formatlash"
      class="flex flex-wrap items-center gap-1 px-2 py-1.5"
      @keydown="handleToolbarKeys"
    >
      <template v-for="(group, g) in toolbarGroups" :key="group[0]?.id">
        <span v-if="g > 0" aria-hidden="true" class="mx-1 h-5 w-px bg-zinc-200 dark:bg-zinc-700" />
        <button
          v-for="item in group"
          :key="item.id"
          type="button"
          :class="button"
          :tabindex="item.id === firstId ? 0 : -1"
          :aria-label="item.label"
          :title="item.label"
          :aria-keyshortcuts="item.shortcut"
          :aria-pressed="item.isActive ? state.active[item.id] : undefined"
          :disabled="!state.enabled[item.id]"
          @mousedown.prevent
          @click="editor.run(item.command())"
        >
          {{ item.text }}
        </button>
      </template>
      <span aria-hidden="true" class="mx-1 h-5 w-px bg-zinc-200 dark:bg-zinc-700" />
      <button
        type="button"
        :class="button"
        tabindex="-1"
        aria-label="Havola"
        title="Havola"
        :aria-pressed="state.link !== null"
        :aria-expanded="linkOpen"
        @mousedown.prevent
        @click="openLink"
      >
        🔗
      </button>
    </div>

    <form
      v-if="linkOpen"
      class="flex flex-wrap items-center gap-2 border-t border-zinc-200 dark:border-zinc-800 px-3 py-2"
      @submit.prevent="applyLink"
    >
      <label for="link-href" class="text-sm text-zinc-600 dark:text-zinc-400">Havola</label>
      <input
        id="link-href"
        v-model="href"
        autofocus
        :aria-invalid="error ? true : undefined"
        :aria-describedby="error ? 'link-error' : undefined"
        class="h-8 min-w-64 flex-1 rounded-md border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-950 px-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100 dark:focus:ring-emerald-500/30"
        @keydown.esc="closeLink"
      />
      <button type="submit" class="h-8 rounded-md bg-emerald-600 px-3 text-sm font-medium text-white hover:bg-emerald-500">
        Qo‘llash
      </button>
      <button
        v-if="state.link !== null"
        type="button"
        class="h-8 rounded-md px-3 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        @click="removeLink"
      >
        Olib tashlash
      </button>
      <p v-if="error" id="link-error" role="alert" class="w-full text-sm text-red-600 dark:text-red-400">{{ error }}</p>
    </form>
  </div>
</template>
