'use client'
import type { DocJSON } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import { toHTML } from '@writeon/html'
import { EditorContent, useEditor } from '@writeon/react'

const extensions = basic()

export function PostEditor({ doc }: { doc: DocJSON }) {
  const editor = useEditor({
    extensions,
    content: doc,
    label: 'Post',
  })

  // Rendered on the server: the text is visible before JavaScript
  // runs. The editor takes over this element when it mounts.
  const html = toHTML(doc, { extensions })

  return <EditorContent editor={editor} html={html} />
}
