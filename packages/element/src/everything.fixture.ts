// One of everything <writeon-editor> can produce, with tricky text. Shared
// by the round-trip and sanitizer tests; a new node or mark must be added here.
import { type DocJSON, SCHEMA_VERSION } from '@writeon/core'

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
export const everything: DocJSON = {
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
