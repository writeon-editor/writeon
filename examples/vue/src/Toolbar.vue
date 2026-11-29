<script setup lang="ts">
import type { Editor } from '@mfsv-rte/core'
import { displayShortcut } from '@mfsv-rte/ui'
import uz from '@mfsv-rte/ui/locales/uz'
import { useImageDialog, useLinkPopover, useMenu, useToolbar, useTooltip } from '@mfsv-rte/vue'
import { pickImageFile, tableMenuItems } from 'example-shared/advanced'
import {
  blockTypeItems,
  blockTypePreview,
  dialogClass,
  icons,
  toolbarItems,
  tooltipClass,
} from 'example-shared/toolbar'
import { mergeProps } from 'vue'

const props = defineProps<{ editor: Editor; canUpload: boolean }>()
// title: false — our tooltip replaces the browser's, so only one shows.
const toolbar = useToolbar(props.editor, { items: toolbarItems, messages: uz, title: false })
const link = useLinkPopover(props.editor, { messages: uz, title: false })
const tooltip = useTooltip()
const blockType = useMenu(props.editor, { items: blockTypeItems, label: uz.blockType })
const image = useImageDialog(props.editor, { messages: uz })
const tableMenu = useMenu(props.editor, { items: tableMenuItems, label: 'Jadval' })
const upload = (): void => {
  image.close()
  pickImageFile(props.editor)
}
// Emerald theme for the Vue example's dialog; one shade darker keeps white text at 4.5:1.
const accent = (classes: string): string =>
  classes
    .replaceAll('indigo-600', 'emerald-700')
    .replaceAll('indigo-500', 'emerald-600')
    .replaceAll('indigo', 'emerald')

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
        <template v-if="item.id === 'bold'">
          <div class="relative">
            <button
              v-bind="mergeProps(toolbar.getCustomItemProps('blockType', blockType.getTriggerProps()), tooltip.getTriggerProps('blockType'))"
              :class="[button, 'w-44 justify-between gap-2']"
            >
              <span class="truncate">{{ blockType.state.value.selected?.label ?? uz.blockType }}</span>
              <span aria-hidden="true">▾</span>
            </button>
            <span
              v-if="!blockType.state.value.open && tooltip.state.value.activeId === 'blockType'"
              v-bind="tooltip.getTooltipProps('blockType')"
              :class="tooltipClass"
            >
              {{ uz.blockType }}
            </span>
            <div
              v-if="blockType.state.value.open"
              v-bind="blockType.getMenuProps()"
              class="absolute left-0 top-full z-10 mt-1 w-56 rounded-lg border border-zinc-200 bg-white p-1 shadow-lg outline-none dark:border-zinc-700 dark:bg-zinc-900"
            >
              <div
                v-for="option in blockType.items"
                :key="option.id"
                v-bind="blockType.getItemProps(option.id)"
                :class="[
                  'flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 outline-none hover:bg-zinc-100 focus:bg-emerald-50 focus:text-emerald-700 aria-disabled:cursor-default aria-disabled:opacity-40 dark:hover:bg-zinc-800 dark:focus:bg-emerald-500/20 dark:focus:text-emerald-300',
                  blockTypePreview[option.id],
                ]"
              >
                <span aria-hidden="true" class="w-4 text-emerald-600 dark:text-emerald-400">
                  {{ blockType.state.value.selected?.id === option.id ? '✓' : '' }}
                </span>
                {{ option.label }}
              </div>
            </div>
          </div>
          <span aria-hidden="true" :class="separator" />
        </template>
        <span class="relative inline-flex">
          <button v-bind="mergeProps(toolbar.getItemProps(item.id), tooltip.getTriggerProps(item.id))" :class="button">
            {{ icons[item.id] }}
          </button>
          <span v-if="tooltip.state.value.activeId === item.id" v-bind="tooltip.getTooltipProps(item.id)" :class="tooltipClass">
            {{ item.label }}
            <kbd v-if="item.shortcut" class="ml-1.5 font-sans opacity-60">{{ displayShortcut(item.shortcut) }}</kbd>
          </span>
        </span>
      </template>
      <span aria-hidden="true" :class="separator" />
      <span class="relative inline-flex">
        <button
          v-bind="mergeProps(toolbar.getCustomItemProps('link', link.getTriggerProps()), tooltip.getTriggerProps('link'))"
          :class="button"
        >
          🔗
        </button>
        <span
          v-if="!link.state.value.open && tooltip.state.value.activeId === 'link'"
          v-bind="tooltip.getTooltipProps('link')"
          :class="tooltipClass"
        >
          {{ uz.link }} <kbd class="ml-1 font-sans opacity-60">{{ displayShortcut('Mod-k') }}</kbd>
        </span>
      </span>
      <span class="relative inline-flex">
        <button
          v-bind="mergeProps(toolbar.getCustomItemProps('image', image.getTriggerProps()), tooltip.getTriggerProps('image'))"
          :class="button"
        >
          🖼
        </button>
        <span
          v-if="!image.state.value.open && tooltip.state.value.activeId === 'image'"
          v-bind="tooltip.getTooltipProps('image')"
          :class="tooltipClass"
        >
          {{ image.state.value.imageSelected ? uz.imageEdit : uz.image }}
        </span>
      </span>
      <div class="relative">
        <button
          v-bind="mergeProps(toolbar.getCustomItemProps('table', tableMenu.getTriggerProps()), tooltip.getTriggerProps('table'))"
          :class="button"
        >
          ▦
        </button>
        <span
          v-if="!tableMenu.state.value.open && tooltip.state.value.activeId === 'table'"
          v-bind="tooltip.getTooltipProps('table')"
          :class="tooltipClass"
        >
          Jadval
        </span>
        <div
          v-if="tableMenu.state.value.open"
          v-bind="tableMenu.getMenuProps()"
          class="absolute right-0 top-full z-10 mt-1 w-60 rounded-lg border border-zinc-200 bg-white p-1 shadow-lg outline-none dark:border-zinc-700 dark:bg-zinc-900"
        >
          <div
            v-for="option in tableMenu.items"
            :key="option.id"
            v-bind="tableMenu.getItemProps(option.id)"
            class="cursor-pointer rounded-md px-2 py-1.5 text-sm outline-none hover:bg-zinc-100 focus:bg-emerald-50 focus:text-emerald-800 aria-disabled:cursor-default aria-disabled:opacity-40 dark:hover:bg-zinc-800 dark:focus:bg-emerald-500/20 dark:focus:text-emerald-300"
          >
            {{ option.label }}
          </div>
        </div>
      </div>
    </div>

    <div v-if="image.state.value.open" :class="dialogClass.layer">
      <div v-bind="image.getBackdropProps()" :class="dialogClass.backdrop" />
      <div v-bind="image.getDialogProps()" :class="dialogClass.panel">
        <h2 v-bind="image.getTitleProps()" :class="dialogClass.title">
          {{ image.state.value.mode === 'edit' ? uz.imageEdit : uz.image }}
        </h2>
        <form v-bind="image.getFormProps()" :class="dialogClass.form">
          <label :class="dialogClass.label">
            {{ uz.imageUrl }}
            <input v-bind="image.getSrcInputProps()" :class="accent(dialogClass.input)" />
          </label>
          <label :class="dialogClass.label">
            {{ uz.imageAlt }}
            <input v-bind="image.getAltInputProps()" :class="accent(dialogClass.input)" />
            <span v-bind="image.getAltHintProps()" :class="dialogClass.hint">{{ uz.imageAltHint }}</span>
          </label>
          <label :class="dialogClass.check">
            <input v-bind="image.getDecorativeProps()" class="size-4 accent-emerald-600" />
            {{ uz.imageDecorative }}
          </label>
          <p v-bind="image.getErrorProps()" :class="dialogClass.error">{{ image.state.value.error }}</p>
          <div :class="dialogClass.actions">
            <button
              v-if="canUpload && image.state.value.mode === 'insert'"
              type="button"
              :class="[dialogClass.secondary, 'mr-auto']"
              @click="upload"
            >
              Kompyuterdan yuklash
            </button>
            <button v-bind="image.getCancelProps()" :class="dialogClass.secondary">{{ uz.cancel }}</button>
            <button type="submit" :class="accent(dialogClass.primary)">
              {{ image.state.value.mode === 'edit' ? uz.imageSave : uz.imageInsert }}
            </button>
          </div>
        </form>
      </div>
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
