import type { Editor } from '@mfsv-rte/core'
import {
  type DefineSetupFnComponent,
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
} from 'vue'
import { type KitToolbar, type KitToolbarOptions, mountToolbar } from './toolbar'

export interface ToolbarProps extends KitToolbarOptions {
  editor: Editor
}

/**
 * The default kit toolbar for Vue. Options are read once, on mount.
 *
 * @example
 * ```vue
 * <div class="rte-root">
 *   <Toolbar :editor="editor" :messages="uz" />
 *   <EditorContent :editor="editor" class="rte-content" />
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
    return () => h('div', { ref: host, class: 'rte-kit-host' })
  },
  {
    name: 'RteToolbar',
    props: ['editor', 'messages', 'blockTypes', 'headingLevels', 'link', 'exclude', 'idPrefix'],
  },
)
