import { fetchUploader } from '@mfsv-rte/advanced'
import { advancedSchema } from '@mfsv-rte/advanced/schema'
import { basic } from '@mfsv-rte/core/presets'
import '@mfsv-rte/kit/style.css'
import { Advanced, Toolbar } from '@mfsv-rte/kit/react'
import { EditorContent, useEditor } from '@mfsv-rte/react'

const extensions = [...basic(), advancedSchema()]

// Uploads go to your endpoint, which answers with { url }.
const upload = fetchUploader({ url: '/api/images' })

interface Person {
  id: string
  label: string
}
declare function searchPeople(query: string): Promise<Person[]>

export function Editor() {
  const editor = useEditor({ extensions, label: 'Message' })

  return (
    <div className="rte-root">
      <Toolbar editor={editor} />
      <EditorContent editor={editor} className="rte-content" />

      {/* Loaded on demand, after mount. */}
      <Advanced
        editor={editor}
        upload={upload}
        mentions={searchPeople}
      />
    </div>
  )
}
