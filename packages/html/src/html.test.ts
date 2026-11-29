// @vitest-environment jsdom
import type { DocJSON, NodeJSON } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fromHTML, toHTML } from './index'

const extensions = basic()
const t = (text: string, marks?: NodeJSON['marks']): NodeJSON => ({
  type: 'text',
  text,
  ...(marks && { marks }),
})
const p = (...content: NodeJSON[]): NodeJSON => ({ type: 'paragraph', content })

describe('fromHTML', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('parses supported markup into a versioned document', () => {
    const doc = fromHTML('<h2>Title</h2><p>Hello <strong>world</strong></p>', { extensions })
    expect(doc).toEqual({
      type: 'doc',
      schemaVersion: 1,
      content: [
        { type: 'heading', attrs: { level: 2 }, content: [t('Title')] },
        p(t('Hello '), t('world', [{ type: 'bold' }])),
      ],
    })
  })

  it('round-trips with toHTML', () => {
    const html =
      '<h1>A</h1><p>x <em>y</em> <a href="https://example.com" rel="noopener noreferrer nofollow">z</a></p>' +
      '<ul><li><p>one</p></li></ul><ol start="3"><li><p>two</p></li></ol><blockquote><p>q</p></blockquote>'
    expect(toHTML(fromHTML(html, { extensions }), { extensions })).toBe(html)
  })

  it('drops scripts, handlers, styles and unknown tags', () => {
    const doc = fromHTML(
      '<p onclick="alert(1)" style="color:red">safe<script>alert(1)</script>' +
        '<img src=x onerror="alert(1)"><iframe src="https://evil"></iframe></p>',
      { extensions },
    )
    expect(doc.content).toEqual([p(t('safe'))])
  })

  it('refuses unsafe link protocols but keeps the text', () => {
    const doc = fromHTML('<p><a href="javascript:alert(1)">click</a></p>', { extensions })
    expect(doc.content).toEqual([p(t('click'))])
  })

  it('never runs inline handlers while parsing', () => {
    const spy = vi.fn()
    ;(globalThis as { __pwned?: () => void }).__pwned = spy
    fromHTML('<img src="x" onerror="__pwned()"><svg onload="__pwned()"></svg>', { extensions })
    return new Promise<void>((resolve) =>
      setTimeout(() => {
        expect(spy).not.toHaveBeenCalled()
        resolve()
      }, 20),
    )
  })

  it('unwraps the Google Docs <b style="font-weight:normal"> wrapper', () => {
    const doc = fromHTML(
      '<b style="font-weight:normal" id="docs-internal-guid-1"><p><span>plain</span></p></b>',
      { extensions },
    )
    expect(doc.content).toEqual([p(t('plain'))])
  })

  it('returns an empty paragraph for empty input', () => {
    expect(fromHTML('', { extensions }).content).toEqual([{ type: 'paragraph' }])
  })

  it('accepts an explicit document', () => {
    const other = document.implementation.createHTMLDocument('')
    expect(fromHTML('<p>x</p>', { extensions, document: other }).content).toEqual([p(t('x'))])
  })
})

describe('toHTML', () => {
  it('escapes text', () => {
    const doc: DocJSON = { type: 'doc', schemaVersion: 1, content: [p(t('<b>&'))] }
    expect(toHTML(doc, { extensions })).toBe('<p>&lt;b&gt;&amp;</p>')
  })
})
