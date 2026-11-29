import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import LiveEditor from './LiveEditor.vue'
import './brand.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('LiveEditor', LiveEditor)
  },
} satisfies Theme
