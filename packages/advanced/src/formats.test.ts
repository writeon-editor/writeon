// @vitest-environment jsdom
// Advanced nodes through every format: HTML, server validation, Markdown.
import type { DocJSON, NodeJSON } from '@mfsv-rte/core'
import { basic } from '@mfsv-rte/core/presets'
import { fromHTML, toHTML } from '@mfsv-rte/html'
import { fromMarkdown, toMarkdown } from '@mfsv-rte/markdown'
import { validate } from '@mfsv-rte/server'
import { describe, expect, it } from 'vitest'
import { advancedSchema } from './schema'

const extensions = [...basic(), advancedSchema()]
const t = (text: string): NodeJSON => ({ type: 'text', text })
const p = (text: string): NodeJSON => ({ type: 'paragraph', content: [t(text)] })
const task = (checked: boolean, ...content: NodeJSON[]): NodeJSON => ({
  type: 'taskItem',
  attrs: { checked },
  content,
})
const code = (language: string | null, text: string): NodeJSON => ({
  type: 'codeBlock',
  attrs: { language },
  content: [t(text)],
})
const docOf = (...content: NodeJSON[]): DocJSON => ({ type: 'doc', schemaVersion: 1, content })

const sample = docOf(
  { type: 'taskList', content: [task(true, p('done')), task(false, p('todo'))] },
  code('ts', 'const a = 1 < 2\n  && "x"'),
)

describe('HTML', () => {
  it('renders static HTML with disabled checkboxes and escaped code', () => {
    expect(toHTML(sample, { extensions })).toBe(
      '<ul data-type="taskList">' +
        '<li data-type="taskItem" data-checked="true"><input type="checkbox" disabled checked contenteditable="false"><div><p>done</p></div></li>' +
        '<li data-type="taskItem" data-checked="false"><input type="checkbox" disabled contenteditable="false"><div><p>todo</p></div></li>' +
        '</ul>' +
        '<pre data-language="ts"><code class="language-ts">const a = 1 &lt; 2\n  &amp;&amp; "x"</code></pre>',
    )
  })

  it('round-trips through fromHTML', () => {
    expect(fromHTML(toHTML(sample, { extensions }), { extensions })).toEqual(sample)
  })

  it('reads GitHub task lists and code language classes', () => {
    const html =
      '<ul class="contains-task-list"><li class="task-list-item"><input type="checkbox" checked disabled> shipped</li></ul>' +
      '<pre><code class="language-python">print(1)</code></pre>'
    expect(fromHTML(html, { extensions }).content).toEqual([
      { type: 'taskList', content: [task(true, p('shipped'))] },
      code('python', 'print(1)'),
    ])
  })

  it('drops a language that could inject markup', () => {
    const html = '<pre data-language="x&quot; onclick=&quot;y"><code>a</code></pre>'
    expect(fromHTML(html, { extensions }).content).toEqual([code(null, 'a')])
  })
})

describe('server validate()', () => {
  it('accepts advanced nodes when given the same schema', () => {
    const result = validate(sample, { extensions })
    expect(result.ok && result.doc).toEqual(sample)
  })

  it('strips an invalid language and rejects advanced nodes without the schema', () => {
    const bad = docOf(code('a b"', 'x'))
    const stripped = validate(bad, { extensions })
    expect(stripped.ok).toBe(true)
    expect(stripped.ok && stripped.doc.content[0]).not.toEqual(code('a b"', 'x'))
    expect(validate(sample, { extensions: basic(), mode: 'strict' }).ok).toBe(false)
  })
})

describe('Markdown', () => {
  it('writes and reads task lists and fenced code', () => {
    const md = toMarkdown(sample, { extensions })
    expect(md).toBe('- [x] done\n- [ ] todo\n\n```ts\nconst a = 1 < 2\n  && "x"\n```')
    expect(fromMarkdown(md, { extensions })).toEqual(sample)
  })

  it('keeps nested content of task items aligned', () => {
    const doc = docOf({ type: 'taskList', content: [task(false, p('a'), p('b'))] })
    const md = toMarkdown(doc, { extensions })
    expect(md).toBe('- [ ] a\n\n  b')
    expect(fromMarkdown(md, { extensions })).toEqual(doc)
  })
})
