<script setup lang="ts">
defineProps<{ title: string; text: string }>()
</script>

<template>
  <section class="rounded-xl border border-zinc-200 bg-white">
    <h2 class="border-b border-zinc-200 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
      {{ title }}
    </h2>
    <pre class="max-h-80 overflow-auto whitespace-pre-wrap break-words p-4 text-xs leading-relaxed text-zinc-700">{{ text }}</pre>
  </section>
</template>
