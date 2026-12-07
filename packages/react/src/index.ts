/**
 * React bindings: `useEditor`, `useEditorState`, `<EditorContent>` and hooks
 * for every headless UI controller.
 *
 * @packageDocumentation
 * @module @writeon/react
 */

import { createEditor, type Editor, type EditorOptions, type EditorSnapshot } from '@writeon/core'
import {
  createElement,
  type HTMLAttributes,
  type ReactElement,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'

/** Options for `useEditor()`. `element` is handled by `<EditorContent>`. */
export type UseEditorOptions = Omit<EditorOptions, 'element'>

// React 18 warns about useLayoutEffect during server rendering.
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

// Destroy is deferred by one task: React StrictMode unmounts and immediately
// remounts every effect in development, and the editor must survive that.
const pendingDestroy = new WeakMap<Editor, ReturnType<typeof setTimeout>>()

/**
 * Create an editor for the lifetime of the component.
 *
 * - The editor is created once. `content` and `label` are read on creation
 *   only; use `editor.setContent()` to replace the document later.
 * - `editable` is applied whenever it changes.
 * - `onChange`, `onFocus` and `onBlur` always call the latest callback.
 * - The editor is destroyed when the component unmounts.
 *
 * @example
 * ```tsx
 * const editor = useEditor({ extensions, content: initial, label: 'Article text' })
 * return <EditorContent editor={editor} />
 * ```
 */
export function useEditor(options: UseEditorOptions): Editor {
  const latest = useRef(options)
  latest.current = options

  const [editor] = useState(() =>
    createEditor({
      ...options,
      onChange: (e) => latest.current.onChange?.(e),
      onFocus: (e) => latest.current.onFocus?.(e),
      onBlur: (e) => latest.current.onBlur?.(e),
    }),
  )

  const editable = options.editable ?? true
  useEffect(() => {
    editor.setEditable(editable)
  }, [editor, editable])

  useEffect(() => {
    const pending = pendingDestroy.get(editor)
    if (pending !== undefined) {
      clearTimeout(pending)
      pendingDestroy.delete(editor)
    }
    return () => {
      pendingDestroy.set(
        editor,
        setTimeout(() => {
          pendingDestroy.delete(editor)
          editor.destroy()
        }, 0),
      )
    }
  }, [editor])

  return editor
}

/**
 * Read part of the editor state and re-render only when it changes.
 *
 * @example
 * ```tsx
 * const isBold = useEditorState(editor, (s) => s.marks.has('bold'))
 * const canUndo = useEditorState(editor, (s) => s.canUndo)
 * ```
 */
export function useEditorState<T>(
  editor: Editor,
  selector: (snapshot: EditorSnapshot) => T,
  isEqual: (a: T, b: T) => boolean = Object.is,
): T {
  const cache = useRef<{ snapshot: EditorSnapshot; selector: unknown; value: T } | null>(null)

  const getValue = (): T => {
    const snapshot = editor.getSnapshot()
    const cached = cache.current
    if (cached && cached.snapshot === snapshot && cached.selector === selector) return cached.value
    const value = selector(snapshot)
    // Keep the previous value when it is equal, so React can bail out.
    const stable = cached && isEqual(cached.value, value) ? cached.value : value
    cache.current = { snapshot, selector, value: stable }
    return stable
  }

  return useSyncExternalStore(editor.subscribe, getValue, getValue)
}

/** Props for `<EditorContent>`. */
export interface EditorContentProps extends HTMLAttributes<HTMLDivElement> {
  /** The editor to mount into the inner element; it is unmounted when the component unmounts. */
  editor: Editor
  /**
   * HTML shown until the editor mounts, so server-rendered pages (Next.js,
   * Remix) show the content at once instead of an empty box. Make it with
   * `toHTML()` from `@writeon/html`, from the same document you pass as
   * `content`. Only the first value is used; the editor owns the DOM after mount.
   *
   * @example
   * ```tsx
   * <EditorContent editor={editor} html={toHTML(doc, { extensions })} />
   * ```
   */
  html?: string | undefined
}

/**
 * The editable area. Renders a wrapper `<div>` that receives your props
 * (`className`, `id`, `data-*`) and an inner `<div>` that the editor owns.
 * Keeping them separate stops React and ProseMirror from fighting over the
 * same element's attributes (ProseMirror adds `class="ProseMirror"`, `role`, ARIA).
 */
export function EditorContent({ editor, html, ...rest }: EditorContentProps): ReactElement {
  const ref = useRef<HTMLDivElement>(null)
  // Frozen: a new string later must never make React overwrite the editor's DOM.
  const [initial] = useState(() => (html === undefined ? undefined : { __html: html }))

  useIsomorphicLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    editor.mount(element)
    return () => editor.unmount()
  }, [editor])

  return createElement(
    'div',
    rest,
    createElement(
      'div',
      initial ? { ref, className: 'ProseMirror', dangerouslySetInnerHTML: initial } : { ref },
    ),
  )
}

export {
  mergeProps,
  type ReactProps,
  toReactProps,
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
} from './ui'
