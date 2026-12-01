import { DestroyRef, inject, type Signal, signal } from '@angular/core'
import type { Editor, EditorSnapshot } from '@writeon/core'

// The editor state as a signal. Call it in an injection context (a
// field initializer or the constructor); it stops listening when the
// component is destroyed.
export function editorState(editor: Editor): Signal<EditorSnapshot> {
  const state = signal(editor.getSnapshot())
  const off = editor.subscribe(() => state.set(editor.getSnapshot()))
  inject(DestroyRef).onDestroy(off)
  return state.asReadonly()
}
