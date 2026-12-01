// @vitest-environment jsdom

// <writeon-editor> submits HTML by default and reads it back on the next
// edit. That must not lose anything the editor can produce: every node and
// mark of its schema goes through toHTML → fromHTML here and must come back
// equal.
import { advancedSchema } from '@writeon/advanced/schema'
import { type DocJSON, SCHEMA_VERSION } from '@writeon/core'
import { createSchema } from '@writeon/core/extension'
import { basic } from '@writeon/core/presets'
import { fromHTML, toHTML } from '@writeon/html'
import { describe, expect, it } from 'vitest'

const extensions = [...basic(), advancedSchema()]

const text = (value: string, marks?: { type: string; attrs?: Record<string, unknown> }[]) =>
  marks ? { type: 'text', text: value, marks } : { type: 'text', text: value }
const paragraph = (...content: unknown[]) =>
  content.length > 0 ? { type: 'paragraph', content } : { type: 'paragraph' }
const cell = (type: string, attrs: Record<string, unknown>, value: string) => ({
  type,
  attrs: { colspan: 1, rowspan: 1, colwidth: null, ...attrs },
  content: [paragraph(text(value))],
})

/** One of everything the editor can produce, with tricky text. */
const everything: DocJSON = {
  type: 'doc',
  schemaVersion: SCHEMA_VERSION,
  content: [
    { type: 'heading', attrs: { level: 1 }, content: [text('Title <with> & "quotes"')] },
    { type: 'heading', attrs: { level: 2 }, content: [text('Second')] },
    { type: 'heading', attrs: { level: 3 }, content: [text('Third')] },
    paragraph(
      text('bold', [{ type: 'bold' }]),
      text(' '),
      text('italic', [{ type: 'italic' }]),
      text(' '),
      text('underline', [{ type: 'underline' }]),
      text(' '),
      text('strike', [{ type: 'strike' }]),
      text(' '),
      text('code', [{ type: 'code' }]),
      text(' '),
      text('all', [
        { type: 'bold' },
        { type: 'italic' },
        { type: 'underline' },
        { type: 'strike' },
      ]),
      text(' '),
      text('link', [
        { type: 'link', attrs: { href: 'https://example.com/?a=1&b=2', title: 'A "title"' } },
      ]),
      text(' '),
      text('plain link', [{ type: 'link', attrs: { href: 'mailto:hi@example.com', title: null } }]),
      { type: 'hardBreak' },
      text('after break, '),
      { type: 'mention', attrs: { id: 'u-1', label: 'Ali <Valiyev>' } },
      text(' <script>alert(1)</script> &amp;'),
    ),
    {
      type: 'bulletList',
      content: [
        {
          type: 'listItem',
          content: [
            paragraph(text('one')),
            {
              type: 'orderedList',
              attrs: { order: 3 },
              content: [{ type: 'listItem', content: [paragraph(text('nested three'))] }],
            },
          ],
        },
        { type: 'listItem', content: [paragraph(text('two'))] },
      ],
    },
    { type: 'blockquote', content: [paragraph(text('quoted'))] },
    {
      type: 'codeBlock',
      attrs: { language: 'ts' },
      content: [text('const a = "<b>" && 1\n  next()')],
    },
    { type: 'codeBlock', attrs: { language: null }, content: [text('plain')] },
    {
      type: 'taskList',
      content: [
        { type: 'taskItem', attrs: { checked: true }, content: [paragraph(text('done'))] },
        { type: 'taskItem', attrs: { checked: false }, content: [paragraph(text('todo'))] },
      ],
    },
    {
      type: 'image',
      attrs: {
        src: 'https://example.com/a.png',
        alt: 'A cat',
        title: 'Cat',
        width: 640,
        height: 480,
      },
    },
    {
      type: 'image',
      attrs: { src: '/relative.png', alt: '', title: null, width: null, height: null },
    },
    { type: 'image', attrs: { src: 'b.png', alt: null, title: null, width: null, height: null } },
    {
      type: 'table',
      content: [
        {
          type: 'tableRow',
          content: [
            cell('tableHeader', { colwidth: [120] }, 'Name'),
            cell('tableHeader', {}, 'Value'),
          ],
        },
        {
          type: 'tableRow',
          content: [cell('tableCell', { colspan: 2, colwidth: [120, 80] }, 'wide')],
        },
        {
          type: 'tableRow',
          content: [cell('tableCell', { rowspan: 2 }, 'tall'), cell('tableCell', {}, 'x')],
        },
        { type: 'tableRow', content: [cell('tableCell', {}, 'y')] },
      ],
    },
    paragraph(),
  ],
} as DocJSON

function names(
  node: { type: string; content?: unknown[]; marks?: { type: string }[] },
  into: Set<string>,
) {
  into.add(node.type)
  for (const mark of node.marks ?? []) into.add(mark.type)
  for (const child of node.content ?? []) names(child as never, into)
  return into
}

describe('HTML round trip of the <writeon-editor> schema', () => {
  it('covers every node and mark of the schema', () => {
    const schema = createSchema(extensions)
    const used = names(everything as never, new Set())
    const missing = [...Object.keys(schema.nodes), ...Object.keys(schema.marks)].filter(
      (name) => !used.has(name),
    )
    // A new node or mark must be added to `everything` above.
    expect(missing).toEqual([])
  })

  it('loses nothing: toHTML → fromHTML gives the same document', () => {
    const html = toHTML(everything, { extensions })
    expect(fromHTML(html, { extensions })).toEqual(everything)
  })

  it('is stable: a second round gives the same HTML', () => {
    const html = toHTML(everything, { extensions })
    expect(toHTML(fromHTML(html, { extensions }), { extensions })).toBe(html)
  })
})
