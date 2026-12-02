<script setup lang="ts">
import LiveEditor from './LiveEditor.vue'
</script>

<!--
  The live editor in the home page hero, in place of an image: beside the
  text on wide screens, under it on narrow ones. A window frame with the
  logo's teal glow behind it.
-->
<template>
  <div class="home-demo">
    <div class="home-demo-glow" aria-hidden="true" />
    <div class="home-demo-window">
      <div class="home-demo-bar" aria-hidden="true">
        <span class="home-demo-dot" />
        <span class="home-demo-dot" />
        <span class="home-demo-dot" />
      </div>
      <LiveEditor compact />
    </div>
  </div>
</template>

<style scoped>
.home-demo {
  position: relative;
  width: 100%;
  /* The hero centres its text on narrow screens; the editor stays left. */
  text-align: start;
  max-width: 560px;
  margin: 0 auto;
}
.home-demo-glow {
  position: absolute;
  inset: 8% 4%;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(23, 128, 139, 0.55), rgba(108, 219, 230, 0.25) 55%, transparent 75%);
  filter: blur(56px);
}
.home-demo-window {
  position: relative;
  border: 1px solid rgba(23, 128, 139, 0.35);
  border-radius: 14px;
  background: var(--vp-c-bg);
  box-shadow:
    0 1px 2px rgba(0, 0, 0, 0.06),
    0 24px 48px -12px rgba(18, 102, 111, 0.35);
  overflow: hidden;
}
.home-demo-bar {
  display: flex;
  gap: 6px;
  padding: 10px 12px;
  background: linear-gradient(90deg, #0f5a62, #17808b);
}
.home-demo-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.55);
}
/* The kit draws its own border and radius; the window frame replaces them. */
.home-demo-window :deep(.writeon-root) {
  border: 0;
  border-radius: 0;
}
.home-demo-window :deep(.writeon-content) {
  min-height: 200px;
}
</style>

<style>
/* VitePress sizes the hero image for a square picture: make room for the
   editor instead. Narrow screens: under the text. Wide: half the row. */
.VPHero.has-image .image {
  order: 3;
  margin: 40px 0 0;
}
.VPHero.has-image .image-container {
  width: 100%;
  height: auto;
  transform: none;
}
.VPHero.has-image .image-bg {
  display: none;
}
@media (min-width: 960px) {
  .VPHero.has-image .main {
    width: 50%;
    flex-shrink: 1;
  }
  .VPHero.has-image .image {
    display: flex;
    align-items: center;
    width: 50%;
    margin: 0 0 0 48px;
  }
}
</style>
