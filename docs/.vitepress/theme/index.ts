import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'
import HomeDemo from './HomeDemo.vue'
import LiveEditor from './LiveEditor.vue'
import './brand.css'

export default {
  extends: DefaultTheme,
  // The home page shows the live editor between the hero and the features.
  Layout: () => h(DefaultTheme.Layout, null, { 'home-hero-after': () => h(HomeDemo) }),
  enhanceApp({ app }) {
    app.component('LiveEditor', LiveEditor)
  },
} satisfies Theme
