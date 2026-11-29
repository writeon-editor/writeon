// @vitest-environment jsdom
import type { Editor } from '@mfsv-rte/core'
import { basic } from '@mfsv-rte/core/presets'
import { toHTML } from '@mfsv-rte/html'
import { act, createElement } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EditorContent, useEditor } from './index'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const extensions = basic()
const doc = {
  type: 'doc' as const,
  schemaVersion: 1,
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'server text' }] }],
}

let editor: Editor | null = null
function App({ html }: { html: string }) {
  editor = useEditor({ extensions, label: 'Text', content: doc })
  return createElement(EditorContent, { editor, html, ...{ 'data-testid': 'ed' } })
}

afterEach(() => {
  document.body.innerHTML = ''
  editor = null
})

describe('@mfsv-rte/react hydration', () => {
  it('hydrates server HTML without mismatch and hands the element to the editor', async () => {
    const html = toHTML(doc, { extensions })
    const container = document.createElement('div')
    container.innerHTML = renderToString(createElement(App, { html }))
    document.body.append(container)
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})

    let root: ReturnType<typeof hydrateRoot> | undefined
    await act(async () => {
      root = hydrateRoot(container, createElement(App, { html }))
    })
    expect(errors).not.toHaveBeenCalled()

    const inner = container.querySelector('[data-testid="ed"] > div') as HTMLElement
    expect(inner.getAttribute('contenteditable')).toBe('true')
    expect(inner.getAttribute('role')).toBe('textbox')
    expect(inner.querySelectorAll('p')).toHaveLength(1)
    expect(inner.textContent).toBe('server text')

    // A later, different html value must not overwrite what the editor owns.
    await act(async () => {
      root?.render(createElement(App, { html: '<p>other</p>' }))
    })
    expect(inner.textContent).toBe('server text')
    expect(inner.getAttribute('contenteditable')).toBe('true')

    await act(async () => root?.unmount())
    errors.mockRestore()
  })
})
