import { createEditor, type Editor, type EditorOptions, type EditorSnapshot } from '@mfsv-rte/core'
import {
  type DefineSetupFnComponent,
  defineComponent,
  getCurrentScope,
  h,
  type MaybeRefOrGetter,
  onBeforeUnmount,
  onMounted,
  onScopeDispose,
  ref,
  type ShallowRef,
  shallowRef,
  toValue,
  watch,
} from 'vue'

/** Options for `useEditor()`. `element` is handled by `<EditorContent>`; `editable` may be a ref. */
export interface UseEditorOptions extends Omit<EditorOptions, 'element' | 'editable'> {
  editable?: MaybeRefOrGetter<boolean>
}

/**
 * Create an editor for the lifetime of the component (or effect scope).
 *
 * - `content` and `label` are read on creation only; use `editor.setContent()` later.
 * - `editable` can be a ref or getter and is applied whenever it changes.
 * - The editor is destroyed when the scope is disposed (component unmount).
 *
 * @example
 * ```ts
 * const editor = useEditor({ extensions, content: props.initial, label: 'Article text' })
 * ```
 */
export function useEditor(options: UseEditorOptions): Editor {
  const { editable, ...rest } = options
  const editor = createEditor({ ...rest, editable: toValue(editable) ?? true })

  if (editable !== undefined) {
    watch(
      () => toValue(editable),
      (value) => editor.setEditable(value ?? true),
    )
  }
  if (getCurrentScope()) onScopeDispose(() => editor.destroy())
  return editor
}

/**
 * Read part of the editor state as a ref that updates only when the value changes.
 *
 * @example
 * ```ts
 * const isBold = useEditorState(editor, (s) => s.marks.has('bold'))
 * ```
 */
export function useEditorState<T>(
  editor: Editor,
  selector: (snapshot: EditorSnapshot) => T,
  isEqual: (a: T, b: T) => boolean = Object.is,
): Readonly<ShallowRef<T>> {
  const state = shallowRef(selector(editor.getSnapshot()))
  const off = editor.subscribe(() => {
    const next = selector(editor.getSnapshot())
    if (!isEqual(state.value, next)) state.value = next
  })
  if (getCurrentScope()) onScopeDispose(off)
  return state
}

/**
 * The editable area. Renders a wrapper `<div>` that receives fallthrough
 * attributes (`class`, `id`, `data-*`) and an inner `<div>` that the editor
 * owns, so Vue and ProseMirror never patch the same element's attributes.
 */
export const EditorContent: DefineSetupFnComponent<{ editor: Editor }> = defineComponent(
  (props: { editor: Editor }) => {
    // A plain ref (not useTemplateRef) keeps Vue 3.3 support.
    const root = ref<HTMLElement | null>(null)
    onMounted(() => {
      if (root.value) props.editor.mount(root.value)
    })
    onBeforeUnmount(() => props.editor.unmount())
    return () => h('div', [h('div', { ref: root })])
  },
  { name: 'EditorContent', props: ['editor'] },
)

export {
  toVueProps,
  type UseLinkPopoverResult,
  type UseMenuResult,
  type UseToolbarResult,
  type UseTooltipResult,
  useLinkPopover,
  useMenu,
  useToolbar,
  useTooltip,
  type VueProps,
} from './ui'
