import { basic } from '@mfsv-rte/core/presets'
import '@mfsv-rte/kit/style.css'
import { Toolbar } from '@mfsv-rte/kit/react'
import { EditorContent, useEditor } from '@mfsv-rte/react'
import uz from '@mfsv-rte/ui/locales/uz'
import { sampleDoc } from 'example-shared/sample-doc'

const extensions = basic()

/** The same editor with the default kit: one CSS file and <Toolbar />, no styling of your own. */
export function KitDemo() {
  const editor = useEditor({
    extensions,
    content: sampleDoc,
    label: 'Kit namunasi',
    placeholder: 'Yozishni boshlang…',
  })
  return (
    <section className="mt-12">
      <h2 className="text-lg font-semibold tracking-tight">Default kit</h2>
      <p className="mb-4 mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        <code>@mfsv-rte/kit/style.css</code> va <code>{'<Toolbar />'}</code> — o‘z stilingiz kerak
        emas.
      </p>
      <div className="rte-root">
        <Toolbar editor={editor} messages={uz} />
        <EditorContent editor={editor} className="rte-content" />
      </div>
    </section>
  )
}
