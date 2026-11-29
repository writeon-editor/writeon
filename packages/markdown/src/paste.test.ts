// @vitest-environment jsdom
import { createEditor, type Editor } from '@mfsv-rte/core'
import { basic } from '@mfsv-rte/core/presets'
import { afterEach, describe, expect, it } from 'vitest'
import { looksLikeMarkdown, markdownPaste, whenLoaded } from './paste'

const extensions = [...basic(), markdownPaste()]
let editor: Editor | null = null

function mount(): Editor {
  const element = document.createElement('div')
  document.body.append(element)
  editor = createEditor({ extensions, label: 'Text', element })
  return editor
}

// A real paste event, as the browser sends it, with plain text only.
function paste(ed: Editor, text: string, html = ''): void {
  const event = new Event('paste', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'clipboardData', {
    value: {
      types: html ? ['text/plain', 'text/html'] : ['text/plain'],
      getData: (type: string) => (type === 'text/plain' ? text : type === 'text/html' ? html : ''),
    },
  })
  ed.pm.view?.dom.dispatchEvent(event)
}

afterEach(() => {
  editor?.destroy()
  editor = null
  document.body.innerHTML = ''
})

describe('looksLikeMarkdown', () => {
  it.each([
    '# Title',
    'text\n- item',
    '1. first',
    '> quote',
    '```\ncode\n```',
    'a **bold** word',
    'see [docs](https://x.uz)',
    'run `npm i`',
  ])('detects %j', (text) => expect(looksLikeMarkdown(text)).toBe(true))

  it.each(['2*3*4', 'just a sentence.', 'price: $5 - $10', 'C# is a language', '#hashtag'])(
    'ignores %j',
    (text) => expect(looksLikeMarkdown(text)).toBe(false),
  )
})

describe('markdownPaste', () => {
  it('formats plain-text Markdown once the parser has loaded', async () => {
    const ed = mount()
    await whenLoaded()
    paste(ed, '## Title\n\n- **one**\n- two')
    expect(ed.getJSON().content).toEqual([
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Title' }] },
      {
        type: 'bulletList',
        content: [
          {
            type: 'listItem',
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: 'one', marks: [{ type: 'bold' }] }],
              },
            ],
          },
          {
            type: 'listItem',
            content: [{ type: 'paragraph', content: [{ type: 'text', text: 'two' }] }],
          },
        ],
      },
    ])
  })

  it('merges inline Markdown into the current paragraph', async () => {
    const ed = mount()
    await whenLoaded()
    paste(ed, 'a **b** c')
    expect(ed.getJSON().content).toEqual([
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'a ' },
          { type: 'text', text: 'b', marks: [{ type: 'bold' }] },
          { type: 'text', text: ' c' },
        ],
      },
    ])
  })

  it('keeps raw HTML in pasted Markdown as text', async () => {
    const ed = mount()
    await whenLoaded()
    paste(ed, '# <img src=x onerror=alert(1)>')
    expect(ed.pm.view?.dom.querySelector('img')).toBeNull()
    expect(ed.pm.view?.dom.textContent).toBe('<img src=x onerror=alert(1)>')
  })

  it('leaves pastes with HTML to the HTML handling', async () => {
    const ed = mount()
    await whenLoaded()
    paste(ed, '# not a heading', '<p># not a heading</p>')
    expect(ed.getJSON().content).toEqual([
      { type: 'paragraph', content: [{ type: 'text', text: '# not a heading' }] },
    ])
  })

  it('never formats paste-as-plain-text', async () => {
    const ed = mount()
    await whenLoaded()
    // jsdom has no ClipboardEvent; any event will do.
    ed.pm.view?.pasteText('# plain', new Event('paste') as ClipboardEvent)
    expect(ed.getJSON().content).toEqual([
      { type: 'paragraph', content: [{ type: 'text', text: '# plain' }] },
    ])
  })
})
