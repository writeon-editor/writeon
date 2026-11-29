'use client'
import type { DocJSON } from '@mfsv-rte/core'
import { basic } from '@mfsv-rte/core/presets'
import { toHTML } from '@mfsv-rte/html'
import { EditorContent, useEditor } from '@mfsv-rte/react'

const extensions = basic()

export function PostEditor({ doc }: { doc: DocJSON }) {
  const editor = useEditor({ extensions, content: doc, label: 'Post' })
  // Rendered on the server, so the text is visible before JavaScript runs.
  // The editor takes over this element when it mounts.
  return <EditorContent editor={editor} html={toHTML(doc, { extensions })} />
}
