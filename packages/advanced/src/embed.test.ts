// @vitest-environment jsdom
import { createEditor, type DocJSON, type Editor } from '@mfsv-rte/core'
import { basic } from '@mfsv-rte/core/presets'
import { fromHTML, toHTML } from '@mfsv-rte/html'
import { fromMarkdown, toMarkdown } from '@mfsv-rte/markdown'
import { validate } from '@mfsv-rte/server'
import { NodeSelection } from 'prosemirror-state'
import { describe, expect, it } from 'vitest'
import {
  embed,
  embedKinds,
  embedPropsError,
  insertEmbed,
  selectedEmbed,
  updateEmbed,
} from './embed'

const kinds = [
  { id: 'pickup-branches', label: 'Olib ketish filiallari' },
  {
    id: 'product-list',
    label: 'Mahsulotlar',
    props: {
      category: { type: 'string', label: 'Kategoriya', required: true },
      limit: { type: 'number', label: 'Soni', integer: true, min: 1, max: 24, default: 8 },
      compact: { type: 'boolean', label: 'Ixcham' },
      sort: {
        type: 'enum',
        label: 'Tartib',
        options: [
          { value: 'new', label: 'Yangi' },
          { value: 'cheap', label: 'Arzon' },
        ],
      },
    },
  },
] as const
const extensions = [...basic(), embed({ kinds })]

const doc = (...content: unknown[]) => ({ type: 'doc', schemaVersion: 1, content }) as DocJSON
const paragraph = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] })
const embedNode = (kind: string, props?: unknown) => ({
  type: 'embed',
  attrs: { kind, ...(props !== undefined && { props }) },
})

function editorWith(content: DocJSON = doc(paragraph('a'))): Editor {
  return createEditor({ extensions, label: 'Text', content })
}

describe('embed commands', () => {
  it('insert a block with its defaults', () => {
    const editor = editorWith()
    expect(embedKinds(editor.pm.state).map((k) => k.id)).toEqual([
      'pickup-branches',
      'product-list',
    ])
    expect(editor.run(insertEmbed('pickup-branches'))).toBe(true)
    expect(editor.run(insertEmbed('product-list', { category: 'drills' }))).toBe(true)
    const blocks = editor.getJSON().content.filter((node) => node.type === 'embed')
    expect(blocks.map((node) => node.attrs)).toEqual([
      { kind: 'pickup-branches', props: {} },
      { kind: 'product-list', props: { category: 'drills', limit: 8 } },
    ])
  })

  it('leave the cursor in a paragraph after the block', () => {
    const editor = editorWith(doc(paragraph('a')))
    editor.run(insertEmbed('pickup-branches'))
    const { selection, doc: d } = editor.pm.state
    expect(selection.empty).toBe(true)
    expect(selection.$from.parent.type.name).toBe('paragraph')
    expect(d.child(selection.$from.index(0) - 1).type.name).toBe('embed')
  })

  it('refuse unknown kinds, missing required fields and bad values', () => {
    const editor = editorWith()
    expect(editor.can(insertEmbed('unknown'))).toBe(false)
    expect(editor.can(insertEmbed('product-list'))).toBe(false)
    expect(editor.can(insertEmbed('product-list', { category: 'x', limit: 99 }))).toBe(false)
    expect(editor.can(insertEmbed('product-list', { category: 'x', sort: 'random' }))).toBe(false)
    expect(editor.can(insertEmbed('product-list', { category: 'x', extra: 1 }))).toBe(false)
  })

  it('update the selected block', () => {
    const editor = editorWith(doc(embedNode('product-list', { category: 'a' })))
    editor.run((state, dispatch) => {
      dispatch?.(state.tr.setSelection(NodeSelection.create(state.doc, 0)))
      return true
    })
    expect(selectedEmbed(editor.pm.state)?.props).toEqual({ category: 'a' })
    expect(editor.run(updateEmbed({ category: 'b', compact: true }))).toBe(true)
    expect(editor.getJSON().content[0]?.attrs?.props).toEqual({
      category: 'b',
      limit: 8,
      compact: true,
    })
    expect(editor.can(updateEmbed({ category: '' }))).toBe(false)
  })

  it('explain what is wrong with props', () => {
    const [, products] = kinds
    expect(embedPropsError(products, { category: 'x' })).toBe(null)
    expect(embedPropsError(products, {})).toMatch(/"category" is required/)
    expect(embedPropsError(products, { category: 'x', limit: 2.5 })).toMatch(/whole number/)
  })
})

describe('embed in HTML and Markdown', () => {
  const content = doc(
    paragraph('Before'),
    embedNode('product-list', { category: 'drills', limit: 4 }),
    embedNode('pickup-branches'),
  )

  it('renders a placeholder the front end replaces', () => {
    expect(toHTML(content, { extensions })).toBe(
      '<p>Before</p>' +
        '<div class="rte-embed" data-embed="product-list" data-props="{&quot;category&quot;:&quot;drills&quot;,&quot;limit&quot;:4}">[[Mahsulotlar]]</div>' +
        '<div class="rte-embed" data-embed="pickup-branches">[[Olib ketish filiallari]]</div>',
    )
  })

  it('reads them back from HTML, dropping unknown kinds and bad props', () => {
    const html =
      toHTML(content, { extensions }) +
      '<div data-embed="evil">x</div><div data-embed="product-list" data-props="{&quot;limit&quot;:4}">y</div>'
    const parsed = fromHTML(html, { extensions })
    expect(
      parsed.content.filter((node) => node.type === 'embed').map((node) => node.attrs),
    ).toEqual([
      { kind: 'product-list', props: { category: 'drills', limit: 4 } },
      { kind: 'pickup-branches', props: {} },
    ])
  })

  it('round-trips through Markdown as [[kind {json}]]', () => {
    const markdown = toMarkdown(content, { extensions })
    expect(markdown).toBe(
      'Before\n\n[[product-list {"category":"drills","limit":4}]]\n\n[[pickup-branches]]',
    )
    expect(fromMarkdown(markdown, { extensions }).content).toEqual(
      expect.arrayContaining([
        { type: 'embed', attrs: { kind: 'product-list', props: { category: 'drills', limit: 4 } } },
        { type: 'embed', attrs: { kind: 'pickup-branches', props: {} } },
      ]),
    )
    // Not a known kind: stays text.
    expect(fromMarkdown('[[nope]]', { extensions }).content[0]?.type).toBe('paragraph')
  })
})

describe('embed on the server', () => {
  it('keeps valid blocks', () => {
    const result = validate(doc(embedNode('product-list', { category: 'x', compact: false })), {
      extensions,
    })
    expect(result.ok && result.removed).toEqual([])
  })

  it('drops unknown kinds, props that do not fit the kind, and unsafe shapes', () => {
    const result = validate(
      doc(
        paragraph('keep'),
        embedNode('evil'),
        embedNode('product-list', { limit: 4 }),
        embedNode('product-list', { category: 'x', extra: 'y' }),
        embedNode('product-list', { category: { nested: true } }),
        embedNode('pickup-branches', JSON.parse('{"__proto__":{"polluted":1}}')),
      ),
      { extensions },
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.doc.content).toEqual([paragraph('keep'), embedNode('pickup-branches', {})])
    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
    expect(result.removed.length).toBeGreaterThanOrEqual(4)
  })
})

describe('embed configuration', () => {
  it('rejects ids and field names that are not plain', () => {
    expect(() => embed({ kinds: [{ id: 'a b', label: 'x' }] })).toThrow(/letters, digits, - or _/)
    expect(() =>
      embed({
        kinds: [{ id: 'a', label: 'x', props: { 'bad-key': { type: 'boolean', label: 'y' } } }],
      }),
    ).toThrow(/letters, digits or _/)
  })
})
