import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'
import Demo from './Demo.vue'
import HomeDemo from './HomeDemo.vue'
import LiveEditor from './LiveEditor.vue'
import './brand.css'

export default {
  extends: DefaultTheme,
  // The home page shows the live editor in the hero, where an image would be.
  Layout: () => h(DefaultTheme.Layout, null, { 'home-hero-image': () => h(HomeDemo) }),
  enhanceApp({ app }) {
    app.component('LiveEditor', LiveEditor)
    app.component('Demo', Demo)
  },
} satisfies Theme
