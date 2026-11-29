<script setup lang="ts">
import type { Editor } from '@writeon/core'
import uz from '@writeon/ui/locales/uz'
import { useSuggestionMenu } from '@writeon/vue'
import { mentionItems, slashItems } from 'example-shared/suggestions'
import SuggestionList from './SuggestionList.vue'

// "/" opens commands, "@" opens people (needs advanced mode).
const props = defineProps<{ editor: Editor }>()
const slash = useSuggestionMenu(props.editor, {
  char: '/',
  label: 'Buyruqlar',
  items: slashItems,
  messages: uz,
})
const mention = useSuggestionMenu(props.editor, {
  char: '@',
  label: 'Odamlar',
  items: mentionItems,
  messages: uz,
})
</script>

<template>
  <SuggestionList :menu="slash" />
  <SuggestionList :menu="mention" />
</template>
