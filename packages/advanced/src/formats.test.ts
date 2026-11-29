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

describe('images across formats', () => {
  const image = (attrs: Record<string, unknown>): NodeJSON => ({
    type: 'image',
    attrs: { alt: null, title: null, width: null, height: null, ...attrs },
  })

  it('renders HTML, keeping alt semantics', () => {
    const doc = docOf(
      image({ src: 'https://cdn.uz/a.png', alt: 'Logo', width: 120, height: 40 }),
      image({ src: '/b.png', alt: '' }),
    )
    expect(toHTML(doc, { extensions })).toBe(
      '<img src="https://cdn.uz/a.png" alt="Logo" width="120" height="40"><img src="/b.png" alt="">',
    )
    expect(fromHTML(toHTML(doc, { extensions }), { extensions })).toEqual(doc)
  })

  it('drops unsafe images from pasted HTML', () => {
    const html =
      '<p>a</p><img src="javascript:alert(1)"><img src="data:image/svg+xml;base64,PHN2Zz4="><img src="https://ok.uz/i.png" alt="ok">'
    expect(fromHTML(html, { extensions }).content).toEqual([
      p('a'),
      image({ src: 'https://ok.uz/i.png', alt: 'ok' }),
    ])
  })

  it('server validate() drops images with unsafe sources', () => {
    const bad = docOf(p('x'), image({ src: 'data:image/svg+xml;base64,PHN2Zz4=' }))
    const result = validate(bad, { extensions })
    expect(result.ok && result.doc.content).toEqual([p('x')])
  })

  it('round-trips through Markdown; an empty alt reads as not described', () => {
    const doc = docOf(image({ src: 'https://cdn.uz/a b.png', alt: 'A [chart]', title: 'Q3' }))
    const md = toMarkdown(doc, { extensions })
    expect(md).toBe('![A \\[chart\\]](<https://cdn.uz/a b.png> "Q3")')
    expect(fromMarkdown(md, { extensions })).toEqual(doc)
    expect(fromMarkdown('![](/x.png)', { extensions }).content).toEqual([image({ src: '/x.png' })])
    expect(fromMarkdown('![x](javascript:alert(1))', { extensions }).content).toEqual([p('x')])
  })
})

describe('tables across formats', () => {
  const c = (type: 'tableCell' | 'tableHeader', text: string, attrs = {}): NodeJSON => ({
    type,
    attrs: { colspan: 1, rowspan: 1, colwidth: null, ...attrs },
    content: [p(text)],
  })
  const row = (...cells: NodeJSON[]): NodeJSON => ({ type: 'tableRow', content: cells })
  const table = (...rows: NodeJSON[]): NodeJSON => ({ type: 'table', content: rows })
  const simple = docOf(
    table(
      row(c('tableHeader', 'Name'), c('tableHeader', 'Role')),
      row(c('tableCell', 'Ali'), c('tableCell', 'Dev | Ops')),
    ),
  )

  it('renders and parses HTML, keeping spans and widths', () => {
    const doc = docOf(
      table(
        row(c('tableHeader', 'A', { colspan: 2, colwidth: [100, 50] })),
        row(c('tableCell', 'x'), c('tableCell', 'y')),
      ),
    )
    const html = toHTML(doc, { extensions })
    expect(html).toBe(
      '<table><tbody><tr><th colspan="2" data-colwidth="100,50"><p>A</p></th></tr>' +
        '<tr><td><p>x</p></td><td><p>y</p></td></tr></tbody></table>',
    )
    expect(fromHTML(html, { extensions })).toEqual(doc)
  })

  it('server validate() strips an invalid span', () => {
    const bad = docOf(table(row(c('tableCell', 'x', { colspan: 0 }))))
    const result = validate(bad, { extensions })
    expect(result.ok && result.doc).not.toEqual(bad)
  })

  it('writes and reads GitHub tables', () => {
    const md = toMarkdown(simple, { extensions })
    expect(md).toBe('| Name | Role |\n| --- | --- |\n| Ali | Dev \\| Ops |')
    expect(fromMarkdown(md, { extensions })).toEqual(simple)
  })
})

describe('mentions across formats', () => {
  const mention: NodeJSON = { type: 'mention', attrs: { id: 'u1', label: 'Ali <V>' } }
  const doc = docOf({ type: 'paragraph', content: [t('Hi '), mention, t('!')] })

  it('renders escaped HTML and parses it back', () => {
    const html = toHTML(doc, { extensions })
    expect(html).toBe(
      '<p>Hi <span data-type="mention" data-id="u1" data-label="Ali &lt;V&gt;">@Ali &lt;V&gt;</span>!</p>',
    )
    expect(fromHTML(html, { extensions })).toEqual(doc)
  })

  it('server validate() drops a mention without an id', () => {
    const bad = docOf({
      type: 'paragraph',
      content: [t('a'), { type: 'mention', attrs: { id: '', label: 'x' } }],
    })
    const result = validate(bad, { extensions })
    expect(result.ok && result.doc.content).toEqual([p('a')])
  })

  it('writes Markdown as plain @label text', () => {
    expect(toMarkdown(doc, { extensions })).toBe('Hi \\@Ali \\<V\\>!')
  })
})
