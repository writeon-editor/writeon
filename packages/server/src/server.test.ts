// Plain Node: the server package must work without a DOM.

import type { DocJSON, NodeJSON } from '@writeon/core'
import { defineExtension } from '@writeon/core/extension'
import { basic } from '@writeon/core/presets'
import { describe, expect, it } from 'vitest'
import { toSafeHTML, validate } from './index'

const extensions = basic()
const p = (...content: NodeJSON[]): NodeJSON => ({ type: 'paragraph', content })
const t = (text: string, marks?: NodeJSON['marks']): NodeJSON => ({
  type: 'text',
  text,
  ...(marks && { marks }),
})
const docOf = (...content: unknown[]): DocJSON =>
  ({ type: 'doc', schemaVersion: 1, content }) as DocJSON

function clean(input: unknown, opts: Partial<Parameters<typeof validate>[1]> = {}) {
  const result = validate(input, { extensions, ...opts })
  if (!result.ok) throw new Error(`expected ok, got ${JSON.stringify(result.errors)}`)
  return result
}
const codes = (issues: { code: string }[]): string[] =>
  [...new Set(issues.map((i) => i.code))].sort()

describe('validate: valid documents', () => {
  it('returns a valid document unchanged, with nothing removed', () => {
    const input = docOf(
      { type: 'heading', attrs: { level: 2 }, content: [t('Title')] },
      p(t('Hello '), t('world', [{ type: 'bold' }])),
      { type: 'bulletList', content: [{ type: 'listItem', content: [p(t('item'))] }] },
      p(t('site', [{ type: 'link', attrs: { href: 'https://example.com', title: null } }])),
    )
    const result = clean(input)
    expect(result.removed).toEqual([])
    expect(result.doc).toEqual(input)
  })

  it('accepts a JSON string', () => {
    expect(clean(JSON.stringify(docOf(p(t('x'))))).doc.content).toEqual([p(t('x'))])
  })

  it('fills an empty document', () => {
    expect(clean(docOf()).doc.content).toEqual([{ type: 'paragraph' }])
  })

  it('strict mode accepts a valid document', () => {
    expect(validate(docOf(p(t('ok'))), { extensions, mode: 'strict' }).ok).toBe(true)
  })
})

describe('validate: rejected input', () => {
  it.each([
    ['not JSON', '{nope', 'invalid-json'],
    ['a number', 42, 'invalid-shape'],
    ['an array', [], 'invalid-shape'],
    ['wrong root type', { type: 'paragraph', content: [] }, 'invalid-shape'],
    ['missing content', { type: 'doc' }, 'invalid-shape'],
    ['non-integer version', { type: 'doc', schemaVersion: '1', content: [] }, 'version'],
    ['newer version', { type: 'doc', schemaVersion: 999, content: [] }, 'version'],
  ])('%s', (_name, input, code) => {
    const result = validate(input, { extensions })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors[0]?.code).toBe(code)
  })

  it('enforces maxBytes', () => {
    const big = docOf(p(t('x'.repeat(2000))))
    const result = validate(big, { extensions, limits: { maxBytes: 1000 } })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors[0]?.code).toBe('limit')
  })

  it('enforces maxDepth, even in strip mode', () => {
    let node: NodeJSON = p(t('deep'))
    for (let i = 0; i < 50; i++) node = { type: 'blockquote', content: [node] }
    const result = validate(docOf(node), { extensions })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors[0]?.code).toBe('limit')
  })

  it('enforces maxNodes', () => {
    const many = docOf(...Array.from({ length: 200 }, () => p(t('x'))))
    const result = validate(many, { extensions, limits: { maxNodes: 100 } })
    expect(result.ok).toBe(false)
  })

  it('rejects cyclic input without crashing', () => {
    const cyclic: Record<string, unknown> = { type: 'doc', content: [] }
    ;(cyclic.content as unknown[]).push(cyclic)
    expect(validate(cyclic, { extensions }).ok).toBe(false)
  })
})

describe('validate: XSS and injection (strip mode)', () => {
  it('unwraps unknown nodes such as <script>, keeping text as text', () => {
    const result = clean(docOf({ type: 'script', content: [t('alert(1)')] }))
    expect(result.doc.content).toEqual([p(t('alert(1)'))])
    expect(codes(result.removed)).toEqual(['unknown-node'])
  })

  it('drops unknown attributes such as event handlers', () => {
    const result = clean(
      docOf({ type: 'paragraph', attrs: { onclick: 'alert(1)' }, content: [t('x')] }),
    )
    expect(result.doc.content).toEqual([p(t('x'))])
    expect(codes(result.removed)).toEqual(['unknown-attr'])
  })

  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    ' javascript:alert(1)',
    'java\tscript:alert(1)',
    'data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==',
    'vbscript:msgbox(1)',
  ])('removes link mark with %j but keeps the text', (href) => {
    const result = clean(docOf(p(t('click', [{ type: 'link', attrs: { href } }]))))
    expect(result.doc.content).toEqual([p(t('click'))])
    expect(codes(result.removed)).toEqual(['unsafe-url'])
  })

  it('applies the urls.protocols allow-list', () => {
    const input = docOf(p(t('x', [{ type: 'link', attrs: { href: 'http://plain.uz' } }])))
    expect(clean(input).removed).toEqual([])
    expect(codes(clean(input, { urls: { protocols: ['https'] } }).removed)).toEqual(['unsafe-url'])
  })

  it('drops non-primitive attribute values', () => {
    const result = clean(
      docOf({ type: 'heading', attrs: { level: { toString: 'x' } }, content: [t('H')] }),
    )
    expect(result.doc.content[0]).toEqual({
      type: 'heading',
      attrs: { level: 1 },
      content: [t('H')],
    })
    expect(codes(result.removed)).toEqual(['invalid-attr'])
  })

  it('resets attribute values that fail validation', () => {
    const result = clean(
      docOf({ type: 'heading', attrs: { level: '1 onload=alert(1)' }, content: [t('H')] }),
    )
    expect(result.doc.content[0]).toMatchObject({ type: 'heading', attrs: { level: 1 } })
    const seven = clean(docOf({ type: 'heading', attrs: { level: 7 }, content: [t('H')] }))
    expect(seven.doc.content[0]).toMatchObject({ attrs: { level: 1 } })
  })

  it('ignores __proto__ keys and never pollutes Object.prototype', () => {
    const json =
      '{"type":"doc","content":[{"type":"paragraph","__proto__":{"polluted":true},' +
      '"attrs":{"__proto__":{"polluted":true}},"content":[{"type":"text","text":"x"}]}]}'
    const result = clean(json)
    expect(result.doc.content).toEqual([p(t('x'))])
    expect(codes(result.removed)).toEqual(['forbidden-key'])
    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
  })

  it('removes unknown marks and junk entries', () => {
    const result = clean(
      docOf(null, 7, 'str', p(t('x', [{ type: 'blink' }])), p({ type: 'text', text: '' })),
    )
    expect(result.doc.content).toEqual([p(t('x')), { type: 'paragraph' }])
    expect(codes(result.removed)).toEqual(['invalid-shape', 'unknown-mark'])
  })

  it('repairs structure: text at the root, list items without a paragraph', () => {
    const result = clean(
      docOf(t('loose'), {
        type: 'bulletList',
        content: [{ type: 'listItem', content: [t('bare')] }],
      }),
    )
    expect(result.doc.content).toEqual([
      p(t('loose')),
      { type: 'bulletList', content: [{ type: 'listItem', content: [p(t('bare'))] }] },
    ])
  })

  it('removes marks that are not allowed together (no bold inside code)', () => {
    const result = clean(docOf(p(t('x', [{ type: 'code' }, { type: 'bold' }]))))
    expect(result.doc.content).toEqual([p(t('x', [{ type: 'code' }]))])
  })

  it('strict mode rejects anything that strip mode would change', () => {
    const result = validate(docOf({ type: 'script', content: [t('x')] }), {
      extensions,
      mode: 'strict',
    })
    expect(result.ok).toBe(false)
    if (!result.ok)
      expect(result.errors[0]).toMatchObject({ code: 'unknown-node', path: 'content[0]' })
  })
})

describe('toSafeHTML', () => {
  it('renders the schema output', () => {
    const doc = docOf(
      { type: 'heading', attrs: { level: 2 }, content: [t('Title')] },
      p(t('a '), t('b', [{ type: 'bold' }]), { type: 'hardBreak' }, t('c')),
      {
        type: 'orderedList',
        attrs: { order: 3 },
        content: [{ type: 'listItem', content: [p(t('i'))] }],
      },
    )
    expect(toSafeHTML(doc, { extensions })).toBe(
      '<h2>Title</h2><p>a <strong>b</strong><br>c</p><ol start="3"><li><p>i</p></li></ol>',
    )
  })

  it('escapes text and attributes', () => {
    const doc = docOf(
      p(
        t('<script>alert(1)</script> & "q"'),
        t('l', [
          { type: 'link', attrs: { href: 'https://x.uz/?a=1&b="2"', title: '" onmouseover="x' } },
        ]),
      ),
    )
    expect(toSafeHTML(doc, { extensions })).toBe(
      '<p>&lt;script&gt;alert(1)&lt;/script&gt; &amp; "q"' +
        '<a href="https://x.uz/?a=1&amp;b=&quot;2&quot;" title="&quot; onmouseover=&quot;x" ' +
        'rel="noopener noreferrer nofollow">l</a></p>',
    )
  })

  it('keeps one <a> around text that changes formatting', () => {
    const link = { type: 'link', attrs: { href: '/x', title: null } }
    const doc = docOf(p(t('a', [link]), t('b', [{ type: 'bold' }, link])))
    expect(toSafeHTML(doc, { extensions })).toBe(
      '<p><a href="/x" rel="noopener noreferrer nofollow">a<strong>b</strong></a></p>',
    )
  })

  it('refuses documents that do not fit the schema', () => {
    expect(() => toSafeHTML(docOf({ type: 'script' }), { extensions })).toThrow()
    expect(() =>
      toSafeHTML(docOf(p(t('x', [{ type: 'link', attrs: { href: 'javascript:x' } }]))), {
        extensions,
      }),
    ).toThrow()
  })

  it('renders what validate() returns', () => {
    const { doc } = clean(docOf({ type: 'script', content: [t('<img src=x onerror=alert(1)>')] }))
    expect(toSafeHTML(doc, { extensions })).toBe('<p>&lt;img src=x onerror=alert(1)&gt;</p>')
  })
})

describe('validate: list attributes (like a table cell colwidth)', () => {
  // A node with a list attribute, checked like prosemirror-tables' colwidth.
  const widths = defineExtension(() => ({
    name: 'widths',
    nodes: {
      box: {
        group: 'block',
        content: 'paragraph+',
        attrs: {
          widths: {
            default: null,
            validate: (value: unknown) => {
              const ok =
                value === null ||
                (Array.isArray(value) &&
                  value.every((w) => typeof w === 'number' && Number.isInteger(w) && w > 0))
              if (!ok) throw new RangeError('widths must be null or a list of pixel widths')
            },
          },
        },
        toDOM: () => ['div', 0],
      },
    },
  }))
  const lists = [...basic(), widths()]
  const boxOf = (value: unknown) =>
    docOf({ type: 'box', attrs: { widths: value }, content: [p(t('x'))] })
  const widthsOf = (doc: DocJSON): unknown =>
    (doc.content?.[0]?.attrs as { widths: unknown }).widths

  it('keeps a valid list, such as the column widths of a resized table', () => {
    const result = validate(boxOf([120, 80]), { extensions: lists, mode: 'strict' })
    expect(result.ok && result.removed).toEqual([])
    expect(result.ok && widthsOf(result.doc)).toEqual([120, 80])
  })

  it('copies the list, so nothing but its items survives', () => {
    const list = Object.assign([120], { extra: 'x' })
    const result = validate(boxOf(list), { extensions: lists })
    const value = result.ok ? widthsOf(result.doc) : null
    expect(value).toEqual([120])
    expect(value).not.toBe(list)
    expect(Object.keys(value as object)).toEqual(['0'])
  })

  it.each([
    ['a value the schema refuses', [-5]],
    ['a string', ['120']],
    ['a nested list', [[120]]],
    ['an object', [{ w: 120 }]],
    // biome-ignore lint/suspicious/noSparseArray: a hole is what this checks
    ['a hole', [, 120]],
    ['too many items', Array.from({ length: 1001 }, () => 1)],
  ])('falls back to the default for %s', (_, value) => {
    const result = validate(boxOf(value), { extensions: lists })
    expect(result.ok && widthsOf(result.doc)).toBeNull()
    expect(result.ok && codes(result.removed)).toEqual(['invalid-attr'])
  })
})

describe('URL protocols come from link() by default', () => {
  const sms = [...basic({ link: { protocols: ['https', 'sms'] } })]
  const doc = docOf(
    p(t('text me', [{ type: 'link', attrs: { href: 'sms:+998901234567', title: null } }])),
  )

  it('validate() keeps a link the editor allows', () => {
    const result = validate(doc, { extensions: sms, mode: 'strict' })
    expect(result.ok && result.removed).toEqual([])
  })

  it('validate() still refuses what link() does not allow', () => {
    const tel = docOf(p(t('call', [{ type: 'link', attrs: { href: 'tel:1', title: null } }])))
    const result = validate(tel, { extensions: sms, mode: 'strict' })
    expect(result.ok).toBe(false)
  })

  it('toSafeHTML() renders it', () => {
    expect(toSafeHTML(doc, { extensions: sms })).toContain('href="sms:+998901234567"')
  })

  it('urls.protocols still overrides', () => {
    const result = validate(doc, { extensions: sms, urls: { protocols: ['https'] } })
    expect(result.ok && codes(result.removed)).toEqual(['unsafe-url'])
  })
})
