import { fetchUploader } from '@writeon/advanced'
import { advancedSchema } from '@writeon/advanced/schema'
import { basic } from '@writeon/core/presets'
import '@writeon/kit/style.css'
import { Advanced, Toolbar } from '@writeon/kit/react'
import { EditorContent, useEditor } from '@writeon/react'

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
    <div className="writeon-root">
      <Toolbar editor={editor} />
      <EditorContent editor={editor} className="writeon-content" />

      {/* Loaded on demand, after mount. */}
      <Advanced
        editor={editor}
        upload={upload}
        mentions={searchPeople}
      />
    </div>
  )
}
