import { fetchUploader } from '@writeon/advanced'
import { advancedSchema } from '@writeon/advanced/schema'
import { video } from '@writeon/advanced/video'
import { basic } from '@writeon/core/presets'
import '@writeon/kit/style.css'
import { Advanced, Toolbar } from '@writeon/kit/react'
import { EditorContent, useEditor } from '@writeon/react'
import uz from '@writeon/ui/locales/uz'
import { kitFormatting } from 'example-shared/kit-formatting'
import { sampleDoc } from 'example-shared/sample-doc'
import { searchPeople } from 'example-shared/suggestions'

// Font, colour and alignment menus come with their extensions.
const extensions = [...basic(), advancedSchema(), ...kitFormatting, video()]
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
        <code>@writeon/kit/style.css</code>, <code>{'<Toolbar />'}</code> va{' '}
        <code>{'<Advanced />'}</code> — o‘z stilingiz kerak emas.
      </p>
      <div className="writeon-root">
        <Toolbar editor={editor} messages={uz} />
        <EditorContent editor={editor} className="writeon-content" />
        <Advanced editor={editor} messages={uz} upload={upload} mentions={searchPeople} />
      </div>
    </section>
  )
}
