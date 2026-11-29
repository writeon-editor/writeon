// Plain Node: server rendering must not touch the DOM.
import { basic } from '@mfsv-rte/core/presets'
import { toHTML } from '@mfsv-rte/html'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { EditorContent, useEditor, useEditorState } from './index'

const extensions = basic()
const doc = {
  type: 'doc' as const,
  schemaVersion: 1,
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hi <there>' }] }],
}

function App({ html }: { html?: string }) {
  const editor = useEditor({ extensions, label: 'Text', content: doc })
  const canUndo = useEditorState(editor, (s) => s.canUndo)
  return createElement(
    'div',
    { 'data-can-undo': canUndo },
    createElement(EditorContent, { editor, html }),
  )
}

describe('@mfsv-rte/react SSR', () => {
  it('renders on the server without a DOM', () => {
    expect(typeof document).toBe('undefined')
    expect(renderToString(createElement(App))).toBe(
      '<div data-can-undo="false"><div><div></div></div></div>',
    )
  })

  it('renders the html prop so the content shows before hydration', () => {
    expect(renderToString(createElement(App, { html: toHTML(doc, { extensions }) }))).toBe(
      '<div data-can-undo="false"><div><div class="ProseMirror"><p>Hi &lt;there&gt;</p></div></div></div>',
    )
  })
})
