import type { Editor, EditorSnapshot } from '@writeon/core'
import { mountToolbar } from '@writeon/kit'
import type { Action } from 'svelte/action'
import { createSubscriber } from 'svelte/reactivity'

// The editor state as a reactive value: read .current in markup or
// in $derived. It listens only while something reads it.
export function editorState(editor: Editor): {
  readonly current: EditorSnapshot
} {
  const subscribe = createSubscriber((update) =>
    editor.subscribe(update),
  )
  return {
    get current() {
      subscribe()
      return editor.getSnapshot()
    },
  }
}

// use:editorContent={editor} mounts the editable area. The editor is
// destroyed together with the element.
export const editorContent: Action<HTMLElement, Editor> = (
  node,
  editor,
) => {
  editor.mount(node)
  return { destroy: () => editor.destroy() }
}

// use:kitToolbar={editor} adds the default kit toolbar.
export const kitToolbar: Action<HTMLElement, Editor> = (
  node,
  editor,
) => {
  const toolbar = mountToolbar(node, editor)
  return { destroy: () => toolbar.destroy() }
}
