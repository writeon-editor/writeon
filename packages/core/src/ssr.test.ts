// Runs in plain Node (no DOM): the core must import and work without a browser.
import { describe, expect, it } from 'vitest'
import { createEditor } from './index'

describe('SSR', () => {
  it('has no DOM globals in this environment', () => {
    expect(typeof document).toBe('undefined')
    expect(typeof window).toBe('undefined')
  })

  it('creates an editor and reads content without a DOM', () => {
    const editor = createEditor({
      extensions: [],
      label: 'Text',
      content: {
        type: 'doc',
        schemaVersion: 1,
        content: [{ type: 'paragraph', content: [{ type: 'text', text: 'server' }] }],
      },
    })
    expect(editor.getJSON().content).toHaveLength(1)
    expect(editor.isEmpty).toBe(false)
    expect(editor.getSnapshot().focused).toBe(false)
    editor.destroy()
  })
})
