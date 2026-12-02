/**
 * Vue components for the default kit: `<Toolbar>` and `<Advanced>`.
 *
 * @packageDocumentation
 * @module @writeon/kit/vue
 */

import type { Editor } from '@writeon/core'
import {
  type DefineSetupFnComponent,
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
} from 'vue'
import type { KitAdvanced, KitAdvancedOptions } from './advanced'
import { type KitToolbar, type KitToolbarOptions, mountToolbar } from './toolbar'

/** Props of `<Toolbar>`: the editor plus `KitToolbarOptions`. */
export interface ToolbarProps extends KitToolbarOptions {
  /** The editor to control. Read once, on mount. */
  editor: Editor
}

/**
 * The default kit toolbar for Vue. Options are read once, on mount.
 *
 * @example
 * ```vue
 * <div class="writeon-root">
 *   <Toolbar :editor="editor" :messages="uz" />
 *   <EditorContent :editor="editor" class="writeon-content" />
 * </div>
 * ```
 */
export const Toolbar: DefineSetupFnComponent<ToolbarProps> = defineComponent(
  (props: ToolbarProps) => {
    const host = ref<HTMLElement | null>(null)
    let toolbar: KitToolbar | undefined
    onMounted(() => {
      if (!host.value) return
      const { editor, ...options } = props
      toolbar = mountToolbar(host.value, editor, options)
    })
    onBeforeUnmount(() => toolbar?.destroy())
    return () => h('div', { ref: host, class: 'writeon-kit-host' })
  },
  {
    name: 'RteToolbar',
    props: [
      'editor',
      'messages',
      'blockTypes',
      'headingLevels',
      'link',
      'exclude',
      'idPrefix',
      'mobile',
    ],
  },
)

/** Props of `<Advanced>`: the editor plus `KitAdvancedOptions`. */
export interface AdvancedProps extends KitAdvancedOptions {
  /** The editor to control. Read once, on mount. */
  editor: Editor
}

/**
 * The default kit's advanced UI for Vue: image dialog and uploads, table
 * actions, the `/` menu, `@` mentions and the selection bubble. Its code is
 * loaded on demand, after mount. Put it inside `.writeon-root`, next to
 * `<Toolbar />`. Options are read once, on mount.
 *
 * @example
 * ```vue
 * <div class="writeon-root">
 *   <Toolbar :editor="editor" :messages="uz" />
 *   <EditorContent :editor="editor" class="writeon-content" />
 *   <Advanced :editor="editor" :messages="uz" :upload="upload" />
 * </div>
 * ```
 */
export const Advanced: DefineSetupFnComponent<AdvancedProps> = defineComponent(
  (props: AdvancedProps) => {
    const host = ref<HTMLElement | null>(null)
    let mounted: KitAdvanced | undefined
    let cancelled = false
    onMounted(() => {
      import('./advanced').then(({ mountAdvanced }) => {
        if (cancelled || !host.value) return
        const { editor, ...options } = props
        mounted = mountAdvanced(host.value, editor, options)
      })
    })
    onBeforeUnmount(() => {
      cancelled = true
      mounted?.destroy()
    })
    return () => h('div', { ref: host, class: 'writeon-kit-advanced' })
  },
  {
    name: 'RteAdvanced',
    props: [
      'editor',
      'messages',
      'upload',
      'accept',
      'maxSize',
      'onUploadError',
      'slash',
      'mentions',
      'bubble',
      'toolbar',
      'idPrefix',
    ],
  },
)
