// Plain Node: server rendering must not touch the DOM.
import { basic } from '@mfsv-rte/core/presets'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { EditorContent, useEditor, useEditorState } from './index'

function App() {
  const editor = useEditor({ extensions: basic(), label: 'Text' })
  const canUndo = useEditorState(editor, (s) => s.canUndo)
  return createElement(
    'div',
    { 'data-can-undo': canUndo },
    createElement(EditorContent, { editor }),
  )
}

describe('@mfsv-rte/react SSR', () => {
  it('renders on the server without a DOM', () => {
    expect(typeof document).toBe('undefined')
    expect(renderToString(createElement(App))).toBe(
      '<div data-can-undo="false"><div><div></div></div></div>',
    )
  })
})
