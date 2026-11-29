// Plain Node: Markdown conversion must work without a DOM.
import type { DocJSON, NodeJSON } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import { describe, expect, it } from 'vitest'
import { decodeEntities } from './entities'
import { fromMarkdown, toMarkdown } from './index'

const extensions = basic()
const t = (text: string, marks?: NodeJSON['marks']): NodeJSON => ({
  type: 'text',
  text,
  ...(marks && { marks }),
})
const p = (...content: NodeJSON[]): NodeJSON =>
  content.length ? { type: 'paragraph', content } : { type: 'paragraph' }
const li = (...content: NodeJSON[]): NodeJSON => ({ type: 'listItem', content })
const docOf = (...content: NodeJSON[]): DocJSON => ({ type: 'doc', schemaVersion: 1, content })
const from = (md: string) => fromMarkdown(md, { extensions })
const to = (doc: DocJSON) => toMarkdown(doc, { extensions })
const link = (href: string, title: string | null = null) => ({
  type: 'link',
  attrs: { href, title },
})

describe('fromMarkdown', () => {
  it('parses headings, marks, links and breaks', () => {
    expect(
      from('## Title\n\na **b** *c* ~~d~~ `e` [f](https://example.com "T")\\\nnext').content,
    ).toEqual([
      { type: 'heading', attrs: { level: 2 }, content: [t('Title')] },
      p(
        t('a '),
        t('b', [{ type: 'bold' }]),
        t(' '),
        t('c', [{ type: 'italic' }]),
        t(' '),
        t('d', [{ type: 'strike' }]),
        t(' '),
        t('e', [{ type: 'code' }]),
        t(' '),
        t('f', [link('https://example.com', 'T')]),
        { type: 'hardBreak' },
        t('next'),
      ),
    ])
  })

  it('parses tight, loose, nested and numbered lists', () => {
    expect(from('- a\n  - b\n\n3. x\n\n   y').content).toEqual([
      {
        type: 'bulletList',
        content: [li(p(t('a')), { type: 'bulletList', content: [li(p(t('b')))] })],
      },
      { type: 'orderedList', attrs: { order: 3 }, content: [li(p(t('x')), p(t('y')))] },
    ])
  })

  it('parses blockquotes and turns soft line breaks into spaces', () => {
    expect(from('> one\n> two').content).toEqual([
      { type: 'blockquote', content: [p(t('one two'))] },
    ])
  })

  it('keeps raw HTML as visible text, never as markup', () => {
    expect(from('<script>alert(1)</script>\n\na <b onclick="x()">b</b>').content).toEqual([
      p(t('<script>alert(1)</script>')),
      p(t('a <b onclick="x()">b</b>')),
    ])
  })

  it('drops unsafe links but keeps their text', () => {
    expect(from('[x](javascript:alert(1)) [y](data:text/html,hi)').content).toEqual([p(t('x y'))])
  })

  it('links GitHub-style autolinks', () => {
    expect(from('see www.example.com').content).toEqual([
      p(t('see '), t('www.example.com', [link('http://www.example.com')])),
    ])
  })

  it('decodes character references, but not inside code', () => {
    expect(from('&amp; &copy; &#169; &unknown; `&amp;`').content).toEqual([
      p(t('& © © &unknown; '), t('&amp;', [{ type: 'code' }])),
    ])
  })

  it('degrades what the basic schema cannot hold', () => {
    expect(from('```js\nconst a\nconst b\n```\n\n---\n\n![alt text](x.png)').content).toEqual([
      p(t('const a', [{ type: 'code' }]), { type: 'hardBreak' }, t('const b', [{ type: 'code' }])),
      p(t('alt text')),
    ])
  })

  it('keeps table content as one paragraph per row', () => {
    expect(from('| a | b |\n|---|---|\n| 1 | 2 |').content).toEqual([p(t('a | b')), p(t('1 | 2'))])
  })

  it('falls back to a paragraph for heading levels the schema does not offer', () => {
    expect(from('###### Deep').content).toEqual([p(t('Deep'))])
  })

  it('returns an empty paragraph for empty input', () => {
    expect(from('').content).toEqual([p()])
  })

  it('refuses input over maxLength', () => {
    expect(() => fromMarkdown('aaaa', { extensions, maxLength: 3 })).toThrow(RangeError)
  })

  it('lets custom rules handle a token type', () => {
    const doc = fromMarkdown('---', {
      extensions,
      rules: { hr: (_token, { schema }) => [schema.node('paragraph', null, schema.text('* * *'))] },
    })
    expect(doc.content).toEqual([p(t('* * *'))])
  })
})

describe('toMarkdown', () => {
  it('writes headings, marks, links and breaks', () => {
    const doc = docOf(
      { type: 'heading', attrs: { level: 2 }, content: [t('Title')] },
      p(
        t('bold', [{ type: 'bold' }]),
        t(' '),
        t('it', [{ type: 'italic' }]),
        t(' '),
        t('del', [{ type: 'strike' }]),
        t(' '),
        t('a`b', [{ type: 'code' }]),
        t(' '),
        t('site', [link('https://example.com/a b', 'say "hi"')]),
        { type: 'hardBreak' },
        t('next'),
      ),
    )
    expect(to(doc)).toBe(
      '## Title\n\n**bold** *it* ~~del~~ ``a`b`` [site](<https://example.com/a b> "say \\"hi\\"")\\\nnext',
    )
  })

  it('moves spaces outside delimiters', () => {
    expect(to(docOf(p(t('a'), t(' b ', [{ type: 'bold' }]), t('c'))))).toBe('a **b** c')
  })

  it('keeps one link around differently formatted parts', () => {
    const l = link('https://example.com')
    expect(to(docOf(p(t('a ', [l]), t('b', [l, { type: 'bold' }]))))).toBe(
      '[a **b**](https://example.com)',
    )
  })

  it('writes tight and loose lists, nested, numbered from their start', () => {
    const doc = docOf(
      {
        type: 'bulletList',
        content: [li(p(t('a')), { type: 'bulletList', content: [li(p(t('b')))] }), li(p(t('c')))],
      },
      { type: 'orderedList', attrs: { order: 3 }, content: [li(p(t('x')), p(t('y')))] },
    )
    expect(to(doc)).toBe('- a\n  - b\n- c\n\n3. x\n\n   y')
  })

  it('keeps adjacent lists apart by switching the marker', () => {
    const list = { type: 'bulletList', content: [li(p(t('a')))] }
    const md = to(docOf(list, list))
    expect(md).toBe('- a\n\n* a')
    expect(from(md).content).toHaveLength(2)
  })

  it('writes blockquotes', () => {
    expect(to(docOf({ type: 'blockquote', content: [p(t('a')), p(t('b'))] }))).toBe('> a\n>\n> b')
  })

  it('leaves out underline, keeping the text', () => {
    expect(to(docOf(p(t('u', [{ type: 'underline' }]), t(' x'))))).toBe('u x')
  })

  it('round-trips link destinations with spaces, parentheses and brackets', () => {
    for (const href of [
      'https://example.com/a b',
      'https://example.com/(x)',
      'https://example.com/a\\b<c>',
    ]) {
      const doc = docOf(p(t('x', [link(href)])))
      expect(from(to(doc))).toEqual(doc)
    }
  })

  it('escapes text so it is not read as Markdown or HTML', () => {
    const md = to(docOf(p(t('# *a* <b>x</b> [l](u) &amp; www.example.com a@b.uz https://x'))))
    expect(md).toBe(
      '\\# \\*a\\* \\<b\\>x\\</b\\> \\[l\\](u) \\&amp; www\\.example.com a\\@b.uz https\\://x',
    )
  })

  it('escapes a line that would read as a table delimiter row', () => {
    const doc = docOf(p(t('x'), { type: 'hardBreak' }, t(':-')))
    expect(to(doc)).toBe('x\\\n\\:-')
    expect(from(to(doc))).toEqual(doc)
  })

  it('accepts custom node and mark serializers', () => {
    const md = toMarkdown(docOf(p(t('u', [{ type: 'underline' }]))), {
      extensions,
      marks: { underline: { open: '<u>', close: '</u>' } },
      nodes: { paragraph: (node, ctx) => `P: ${ctx.inline(node)}` },
    })
    expect(md).toBe('P: <u>u</u>')
  })
})

describe('round trip', () => {
  it('reads its own output back to the same document', () => {
    const doc = docOf(
      { type: 'heading', attrs: { level: 1 }, content: [t('Title #')] },
      p(
        t('Plain '),
        t('bold', [{ type: 'bold' }]),
        t(' and '),
        t('both', [{ type: 'bold' }, { type: 'italic' }]),
        t(', '),
        t('code `x`', [{ type: 'code' }]),
        t(' and '),
        t('a link', [link('https://example.com/?a=1&b=(2)', 'Title')]),
        { type: 'hardBreak' },
        t('1. not a list'),
      ),
      {
        type: 'bulletList',
        content: [
          li(p(t('one')), { type: 'orderedList', attrs: { order: 1 }, content: [li(p(t('two')))] }),
        ],
      },
      { type: 'blockquote', content: [p(t('- quoted'))] },
    )
    expect(from(to(doc))).toEqual(doc)
  })

  it('keeps arbitrary punctuation as literal text', () => {
    const alphabet = [
      '*',
      '_',
      '~',
      '`',
      '[',
      ']',
      '(',
      ')',
      '<',
      '>',
      '#',
      '!',
      '-',
      '+',
      '.',
      '1',
      '|',
      '&',
      ';',
      '\\',
      ':',
      '/',
      '@',
      'a',
      'w',
      ' ',
      '=',
      '"',
    ]
    let seed = 7
    const random = (): number => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    for (let i = 0; i < 500; i++) {
      let text = ''
      const length = 1 + Math.floor(random() * 12)
      for (let j = 0; j < length; j++) text += alphabet[Math.floor(random() * alphabet.length)]
      // Markdown does not keep leading and trailing spaces of a paragraph.
      const expected = text.trim()
      if (expected === '') continue
      const cases: NodeJSON[][] = [
        [p(t(expected))],
        // After a hard break, where block syntax could start a line again.
        [p(t('x'), { type: 'hardBreak' }, t(expected))],
        // Inside formatting, with spaces around it.
        [p(t('x '), t(expected, [{ type: 'bold' }]), t(' y'))],
        [{ type: 'heading', attrs: { level: 2 }, content: [t(expected)] }],
        [{ type: 'bulletList', content: [li(p(t(expected)))] }],
      ]
      for (const content of cases) {
        const md = to(docOf(...content))
        expect({ md, back: from(md).content }).toEqual({ md, back: content })
      }
    }
  })
})

describe('decodeEntities', () => {
  it('replaces invalid code points with U+FFFD', () => {
    expect(decodeEntities('&#0; &#xD800; &#x41;')).toBe('� � A')
  })
})
