// @vitest-environment jsdom
import { basic } from '@mfsv-rte/core/presets'
import { toHTML } from '@mfsv-rte/html'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { EditorContent, useEditor } from './index'

const extensions = basic()
const doc = {
  type: 'doc' as const,
  schemaVersion: 1,
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'server text' }] }],
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('@mfsv-rte/vue hydration', () => {
  it('hydrates server HTML without mismatch and hands the element to the editor', async () => {
    const html = ref(toHTML(doc, { extensions }))
    const App = defineComponent(() => {
      const editor = useEditor({ extensions, label: 'Text', content: doc })
      return () => h(EditorContent, { editor, html: html.value, 'data-testid': 'ed' })
    })
    const container = document.createElement('div')
    container.innerHTML = await renderToString(createSSRApp(App))
    document.body.append(container)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})

    const app = createSSRApp(App)
    app.mount(container)
    await nextTick()
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()

    const inner = container.querySelector('[data-testid="ed"] > div') as HTMLElement
    expect(inner.getAttribute('contenteditable')).toBe('true')
    expect(inner.querySelectorAll('p')).toHaveLength(1)
    expect(inner.textContent).toBe('server text')

    html.value = '<p>other</p>'
    await nextTick()
    expect(inner.textContent).toBe('server text')
    app.unmount()
    warn.mockRestore()
    error.mockRestore()
  })
})
