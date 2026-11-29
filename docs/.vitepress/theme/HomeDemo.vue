<script setup lang="ts">
import LiveEditor from './LiveEditor.vue'
</script>

<!-- The live editor right under the home page hero: try it before reading. -->
<template>
  <section class="home-demo">
    <LiveEditor />
  </section>
</template>

<style scoped>
.home-demo {
  max-width: 960px;
  margin: 0 auto;
  padding: 0 24px 8px;
}
@media (min-width: 640px) {
  .home-demo {
    padding: 0 48px 16px;
  }
}
</style>
