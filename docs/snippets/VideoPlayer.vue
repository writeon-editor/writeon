<script setup lang="ts">
import {
  type VideoAttrs,
  vimeo,
  youtube,
} from '@writeon/advanced/video'
import { computed } from 'vue'

const props = defineProps<{ attrs: VideoAttrs }>()

// The same providers as the editor (not the whole extension: only addresses).
const providers = { youtube: youtube(), vimeo: vimeo() }

const player = computed(() => {
  const provider =
    providers[props.attrs.provider as keyof typeof providers]
  // Check the id again: this JSON may not have been through validate().
  if (!provider || !provider.id.test(props.attrs.id)) return null
  return {
    src: provider.embed(props.attrs.id, {
      start: props.attrs.start ?? null,
    }),
    title: props.attrs.title || `${provider.label} video`,
  }
})
</script>

<!-- A video from the stored JSON, in your own markup. -->
<template>
  <figure v-if="player" class="post-video">
    <iframe
      :src="player.src"
      :title="player.title"
      loading="lazy"
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowfullscreen
      referrerpolicy="strict-origin-when-cross-origin"
      style="width: 100%; aspect-ratio: 16 / 9; border: 0"
    />
    <figcaption v-if="attrs.title">{{ attrs.title }}</figcaption>
  </figure>
</template>
