// Plain Node: server rendering must not touch the DOM.
import { basic } from '@mfsv-rte/core/presets'
import { toHTML } from '@mfsv-rte/html'
import { describe, expect, it } from 'vitest'
import { createSSRApp, defineComponent, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { EditorContent, useEditor } from './index'

const extensions = basic()
const doc = {
  type: 'doc' as const,
  schemaVersion: 1,
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hi <there>' }] }],
}

const App = defineComponent(
  (props: { html?: string }) => {
    const editor = useEditor({ extensions, label: 'Text', content: doc })
    return () => h(EditorContent, { editor, html: props.html })
  },
  { props: ['html'] },
)

describe('@mfsv-rte/vue SSR', () => {
  it('renders an empty editor box without a DOM', async () => {
    expect(typeof document).toBe('undefined')
    expect(await renderToString(createSSRApp(App))).toBe('<div><div></div></div>')
  })

  it('renders the html prop so the content shows before hydration', async () => {
    const html = toHTML(doc, { extensions })
    expect(await renderToString(createSSRApp(App, { html }))).toBe(
      '<div><div class="ProseMirror"><p>Hi &lt;there&gt;</p></div></div>',
    )
  })
})
