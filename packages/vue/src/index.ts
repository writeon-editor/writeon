/**
 * Vue bindings: `useEditor`, `useEditorState`, `<EditorContent>` and
 * composables for every headless UI controller.
 *
 * @packageDocumentation
 * @module @writeon/vue
 */

import { createEditor, type Editor, type EditorOptions, type EditorSnapshot } from '@writeon/core'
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
  /** Whether the user can edit. A ref or getter is watched and applied on change. Default true. */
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

/** Props for `<EditorContent>`. */
export interface EditorContentProps {
  /** The editor to mount into the inner element; it is unmounted when the component unmounts. */
  editor: Editor
  /**
   * HTML shown until the editor mounts, so server-rendered pages (Nuxt) show
   * the content at once instead of an empty box. Make it with `toHTML()` from
   * `@writeon/html`, from the same document you pass as `content`. Only the
   * first value is used; the editor owns the DOM after mount.
   */
  html?: string | undefined
}

/**
 * The editable area. Renders a wrapper `<div>` that receives fallthrough
 * attributes (`class`, `id`, `data-*`) and an inner `<div>` that the editor
 * owns, so Vue and ProseMirror never patch the same element's attributes.
 */
export const EditorContent: DefineSetupFnComponent<EditorContentProps> = defineComponent(
  (props: EditorContentProps) => {
    // A plain ref (not useTemplateRef) keeps Vue 3.3 support.
    const root = ref<HTMLElement | null>(null)
    // Frozen: a new string later must never make Vue overwrite the editor's DOM.
    const initial = props.html
    onMounted(() => {
      if (root.value) props.editor.mount(root.value)
    })
    onBeforeUnmount(() => props.editor.unmount())
    return () =>
      h('div', [
        h(
          'div',
          initial === undefined
            ? { ref: root }
            : { ref: root, class: 'ProseMirror', innerHTML: initial },
        ),
      ])
  },
  { name: 'EditorContent', props: ['editor', 'html'] },
)

export {
  toVueProps,
  type UseBubbleMenuResult,
  type UseImageDialogResult,
  type UseLinkPopoverResult,
  type UseMenuResult,
  type UseSuggestionMenuResult,
  type UseToolbarResult,
  type UseTooltipResult,
  type UseVideoDialogResult,
  useBubbleMenu,
  useImageDialog,
  useLinkPopover,
  useMenu,
  useSuggestionMenu,
  useToolbar,
  useTooltip,
  useVideoDialog,
  type VueProps,
} from './ui'
