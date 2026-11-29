import { fetchUploader } from '@mfsv-rte/advanced'
import { advancedSchema } from '@mfsv-rte/advanced/schema'
import { basic } from '@mfsv-rte/core/presets'
import '@mfsv-rte/kit/style.css'
import { Advanced, Toolbar } from '@mfsv-rte/kit/react'
import { EditorContent, useEditor } from '@mfsv-rte/react'
import uz from '@mfsv-rte/ui/locales/uz'
import { sampleDoc } from 'example-shared/sample-doc'
import { searchPeople } from 'example-shared/suggestions'

const extensions = [...basic(), advancedSchema()]
// The examples' dev server answers POST /api/upload (see vite-upload.mjs).
const upload = fetchUploader({ url: '/api/upload' })

/**
 * The same editor with the default kit: one CSS file, <Toolbar /> and
 * <Advanced /> (loaded on demand), no styling of your own.
 */
export function KitDemo() {
  const editor = useEditor({
    extensions,
    content: sampleDoc,
    label: 'Kit namunasi',
    placeholder: 'Yozishni boshlang… ( / — buyruqlar, @ — odamlar)',
  })
  return (
    <section className="mt-12">
      <h2 className="text-lg font-semibold tracking-tight">Default kit</h2>
      <p className="mb-4 mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        <code>@mfsv-rte/kit/style.css</code>, <code>{'<Toolbar />'}</code> va{' '}
        <code>{'<Advanced />'}</code> — o‘z stilingiz kerak emas.
      </p>
      <div className="rte-root">
        <Toolbar editor={editor} messages={uz} />
        <EditorContent editor={editor} className="rte-content" />
        <Advanced editor={editor} messages={uz} upload={upload} mentions={searchPeople} />
      </div>
    </section>
  )
}
