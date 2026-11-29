import { advancedSchema } from '@mfsv-rte/advanced/schema'
import { type DocJSON, debounce, type Editor } from '@mfsv-rte/core'
import { basic } from '@mfsv-rte/core/presets'
import { fromHTML, officePaste } from '@mfsv-rte/html'
import { markdownPaste } from '@mfsv-rte/markdown/paste'
import { EditorContent, useEditor } from '@mfsv-rte/react'
import { toSafeHTML, validate } from '@mfsv-rte/server'
import { advancedContentClass, enableAdvanced } from 'example-shared/advanced'
import { sampleDoc, sampleImportHTML } from 'example-shared/sample-doc'
import { useEffect, useMemo, useState } from 'react'
import { Bubble } from './Bubble'
import { KitDemo } from './KitDemo'
import { Suggestions } from './Suggestions'
import { ThemeSwitch } from './ThemeSwitch'
import { Toolbar } from './Toolbar'

// Define extensions once, outside components (the server would import the same list).
// advancedSchema() is tiny and always loaded; the advanced behaviour loads on demand.
const extensions = [...basic(), advancedSchema(), officePaste(), markdownPaste()]

export function App() {
  const [doc, setDoc] = useState<DocJSON>(sampleDoc)
  const [readOnly, setReadOnly] = useState(false)
  const [advancedMode, setAdvancedMode] = useState<'off' | 'loading' | 'on'>('off')
  const [uploadError, setUploadError] = useState('')
  const [importHTML, setImportHTML] = useState(sampleImportHTML)
  const syncDoc = useMemo(() => debounce((e: Editor) => setDoc(e.getJSON()), 250), [])

  const editor = useEditor({
    extensions,
    content: sampleDoc,
    label: 'Maqola matni',
    placeholder: 'Yozishni boshlang…',
    editable: !readOnly,
    onChange: syncDoc,
  })

  // Markdown is a separate package, loaded only when needed.
  const [toMarkdown, setToMarkdown] = useState<typeof import('@mfsv-rte/markdown').toMarkdown>()
  useEffect(() => {
    import('@mfsv-rte/markdown').then((m) => setToMarkdown(() => m.toMarkdown))
  }, [])
  const markdown = toMarkdown ? toMarkdown(doc, { extensions }) : 'Yuklanmoqda…'

  // What the backend would do: validate, then render safe HTML.
  const html = useMemo(() => {
    const result = validate(doc, { extensions })
    return result.ok ? toSafeHTML(result.doc, { extensions }) : `Xato: ${result.errors[0]?.message}`
  }, [doc])

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
            React + Tailwind
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">mfsv-rte playground</h1>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <ThemeSwitch />
          <button
            type="button"
            disabled={advancedMode !== 'off'}
            aria-pressed={advancedMode === 'on'}
            onClick={async () => {
              setAdvancedMode('loading')
              await enableAdvanced(editor, setUploadError)
              setAdvancedMode('on')
            }}
            className="h-8 rounded-md border border-zinc-300 px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-60 aria-pressed:border-indigo-500 aria-pressed:bg-indigo-50 aria-pressed:text-indigo-700 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:aria-pressed:bg-indigo-500/20 dark:aria-pressed:text-indigo-300"
          >
            {advancedMode === 'on'
              ? 'Advanced yoqilgan'
              : advancedMode === 'loading'
                ? 'Yuklanmoqda…'
                : 'Advanced rejimni yoqish'}
          </button>
          <label className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
            <input
              type="checkbox"
              className="size-4 accent-indigo-600"
              checked={readOnly}
              onChange={(e) => setReadOnly(e.target.checked)}
            />
            Faqat o‘qish
          </label>
        </div>
      </header>

      <section className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm focus-within:border-indigo-400 dark:focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-100 dark:focus-within:ring-indigo-500/20">
        <Toolbar editor={editor} canUpload={advancedMode === 'on'} />
        <Bubble editor={editor} />
        <Suggestions editor={editor} />
        <EditorContent
          editor={editor}
          className={`prose prose-zinc dark:prose-invert max-w-none px-6 py-5 prose-headings:tracking-tight prose-a:text-indigo-600 dark:prose-a:text-indigo-400 prose-code:rounded prose-code:bg-zinc-100 dark:prose-code:bg-zinc-800 prose-code:px-1.5 prose-code:py-0.5 prose-code:font-normal prose-code:before:content-none prose-code:after:content-none [&_.ProseMirror]:min-h-64 [&_.ProseMirror]:outline-none ${advancedContentClass}`}
        />
      </section>
      <p role="alert" className="mt-2 min-h-5 text-sm text-red-600 dark:text-red-400">
        {uploadError}
      </p>

      <section className="mt-6 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <h2 className="border-b border-zinc-200 dark:border-zinc-800 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          <label htmlFor="import-html">fromHTML — HTML import (xavfli qismlar tashlanadi)</label>
        </h2>
        <div className="flex flex-col gap-3 p-4">
          <textarea
            id="import-html"
            value={importHTML}
            onChange={(e) => setImportHTML(e.target.value)}
            rows={6}
            spellCheck={false}
            className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-transparent p-2 font-mono text-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-500/30"
          />
          <button
            type="button"
            onClick={() => editor.setContent(fromHTML(importHTML, { extensions }))}
            className="self-start h-8 rounded-md bg-indigo-600 px-3 text-sm font-medium text-white hover:bg-indigo-500"
          >
            Editorga yuklash
          </button>
        </div>
      </section>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Panel title="DocJSON — bazaga saqlanadi">{JSON.stringify(doc, null, 2)}</Panel>
        <Panel title="toSafeHTML — serverda tozalangan">{html}</Panel>
        <Panel title="toMarkdown — lazy yuklangan">{markdown}</Panel>
      </div>
      <KitDemo />
    </main>
  )
}

function Panel({ title, children }: { title: string; children: string }) {
  return (
    <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
      <h2 className="border-b border-zinc-200 dark:border-zinc-800 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {title}
      </h2>
      <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words p-4 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
        {children}
      </pre>
    </section>
  )
}
