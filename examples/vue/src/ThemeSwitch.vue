<script setup lang="ts">
import { applyTheme, readTheme, type Theme, themeOptions } from 'example-shared/theme'
import { ref, watchEffect } from 'vue'

// Light / dark / system, as a native radio group (arrow keys, screen readers work as usual).
const theme = ref<Theme>(readTheme())
watchEffect((onCleanup) => onCleanup(applyTheme(theme.value)))
</script>

<template>
  <fieldset class="flex rounded-lg border border-zinc-200 bg-zinc-100 p-0.5 dark:border-zinc-800 dark:bg-zinc-900">
    <legend class="sr-only">Mavzu</legend>
    <label v-for="option in themeOptions" :key="option.value" class="cursor-pointer rounded-md px-2.5 py-1 text-sm text-zinc-600 has-checked:bg-white has-checked:text-zinc-900 has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-emerald-500 dark:text-zinc-400 dark:has-checked:bg-zinc-700 dark:has-checked:text-zinc-100">
      <input v-model="theme" type="radio" name="theme" :value="option.value" class="sr-only" />
      {{ option.label }}
    </label>
  </fieldset>
</template>
