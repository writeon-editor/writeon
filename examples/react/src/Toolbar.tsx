import type { Editor } from '@mfsv-rte/core'
import { setLink, unsetLink } from '@mfsv-rte/core/commands'
import { useEditorState } from '@mfsv-rte/react'
import {
  handleToolbarKeys,
  readToolbarState,
  sameToolbarState,
  toolbarGroups,
} from 'example-shared/toolbar'
import { type FormEvent, Fragment, useState } from 'react'

const button =
  'inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 ' +
  'hover:bg-zinc-100 dark:hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-indigo-500 ' +
  'aria-pressed:bg-indigo-50 dark:aria-pressed:bg-indigo-500/20 aria-pressed:text-indigo-700 dark:aria-pressed:text-indigo-300 disabled:opacity-40 disabled:hover:bg-transparent'

export function Toolbar({ editor }: { editor: Editor }) {
  const state = useEditorState(editor, () => readToolbarState(editor), sameToolbarState)
  const [linkOpen, setLinkOpen] = useState(false)
  const [href, setHref] = useState('')
  const [error, setError] = useState('')

  const openLink = () => {
    setHref(state.link ?? 'https://')
    setError('')
    setLinkOpen((open) => !open)
  }
  const applyLink = (event: FormEvent) => {
    event.preventDefault()
    if (!editor.run(setLink({ href }))) {
      setError('Bu havolaga ruxsat yo‘q (faqat http, https, mailto, tel).')
      return
    }
    setLinkOpen(false)
    editor.focus()
  }

  let first = true
  return (
    <div className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/40">
      <div
        role="toolbar"
        aria-label="Formatlash"
        className="flex flex-wrap items-center gap-1 px-2 py-1.5"
        onKeyDown={(e) => handleToolbarKeys(e.nativeEvent)}
      >
        {toolbarGroups.map((group, g) => (
          <Fragment key={group[0]?.id}>
            {g > 0 && <span aria-hidden className="mx-1 h-5 w-px bg-zinc-200 dark:bg-zinc-700" />}
            {group.map((item) => {
              const tabIndex = first ? 0 : -1
              first = false
              return (
                <button
                  key={item.id}
                  type="button"
                  className={button}
                  tabIndex={tabIndex}
                  aria-label={item.label}
                  title={item.label}
                  aria-keyshortcuts={item.shortcut}
                  aria-pressed={item.isActive ? state.active[item.id] : undefined}
                  disabled={!state.enabled[item.id]}
                  // Keep the editor's selection when clicking a button.
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => editor.run(item.command())}
                >
                  {item.text}
                </button>
              )
            })}
          </Fragment>
        ))}
        <span aria-hidden className="mx-1 h-5 w-px bg-zinc-200 dark:bg-zinc-700" />
        <button
          type="button"
          className={button}
          tabIndex={-1}
          aria-label="Havola"
          title="Havola"
          aria-pressed={state.link !== null}
          aria-expanded={linkOpen}
          onMouseDown={(e) => e.preventDefault()}
          onClick={openLink}
        >
          🔗
        </button>
      </div>

      {linkOpen && (
        <form
          onSubmit={applyLink}
          className="flex flex-wrap items-center gap-2 border-t border-zinc-200 dark:border-zinc-800 px-3 py-2"
        >
          <label htmlFor="link-href" className="text-sm text-zinc-600 dark:text-zinc-400">
            Havola
          </label>
          <input
            id="link-href"
            autoFocus
            value={href}
            onChange={(e) => setHref(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && (setLinkOpen(false), editor.focus())}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'link-error' : undefined}
            className="h-8 min-w-64 flex-1 rounded-md border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-950 px-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-500/30"
          />
          <button
            type="submit"
            className="h-8 rounded-md bg-indigo-600 px-3 text-sm font-medium text-white hover:bg-indigo-500"
          >
            Qo‘llash
          </button>
          {state.link !== null && (
            <button
              type="button"
              className="h-8 rounded-md px-3 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              onClick={() => {
                editor.run(unsetLink())
                setLinkOpen(false)
                editor.focus()
              }}
            >
              Olib tashlash
            </button>
          )}
          {error && (
            <p
              id="link-error"
              role="alert"
              className="w-full text-sm text-red-600 dark:text-red-400"
            >
              {error}
            </p>
          )}
        </form>
      )}
    </div>
  )
}
