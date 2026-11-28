<script setup lang="ts">
defineProps<{ title: string; text: string }>()
</script>

<template>
  <section class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
    <h2 class="border-b border-zinc-200 dark:border-zinc-800 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
      {{ title }}
    </h2>
    <pre class="max-h-80 overflow-auto whitespace-pre-wrap break-words p-4 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">{{ text }}</pre>
  </section>
</template>
