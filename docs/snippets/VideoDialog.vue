<script setup lang="ts">
import type { Editor } from '@writeon/core'
import { formatMessage } from '@writeon/ui'
import uz from '@writeon/ui/locales/uz'
import { useVideoDialog } from '@writeon/vue'

const props = defineProps<{ editor: Editor }>()
const dialog = useVideoDialog(props.editor, { messages: uz })
</script>

<template>
  <!-- "Video", or "Edit video" while a video is selected -->
  <button v-bind="dialog.getTriggerProps()" class="my-icon-button">🎬</button>
  <template v-if="dialog.state.value.open">
    <div v-bind="dialog.getBackdropProps()" class="my-backdrop" />
    <div v-bind="dialog.getDialogProps()" class="my-dialog">
      <h2 v-bind="dialog.getTitleProps()">
        {{ dialog.state.value.mode === 'edit' ? uz.videoEdit : uz.video }}
      </h2>
      <form v-bind="dialog.getFormProps()">
        <label>
          {{ uz.videoUrl }}
          <input v-bind="dialog.getUrlInputProps()" />
        </label>
        <p v-bind="dialog.getUrlHintProps()">
          {{ formatMessage(uz.videoUrlHint, { providers: dialog.state.value.providers.join(', ') }) }}
        </p>
        <label>
          {{ uz.videoTitle }}
          <input v-bind="dialog.getTitleInputProps()" />
        </label>
        <p v-bind="dialog.getTitleHintProps()">{{ uz.videoTitleHint }}</p>
        <p v-bind="dialog.getErrorProps()">{{ dialog.state.value.error }}</p>
        <button v-bind="dialog.getCancelProps()">{{ uz.cancel }}</button>
        <button type="submit">
          {{ dialog.state.value.mode === 'edit' ? uz.videoSave : uz.videoInsert }}
        </button>
      </form>
    </div>
  </template>
</template>
