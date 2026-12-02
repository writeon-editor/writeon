// @vitest-environment jsdom
import { defineExtension } from '@writeon/core/extension'
import { basic } from '@writeon/core/presets'
import { describe, expect, it } from 'vitest'
import { fromHTML, inspectHTML, toHTML } from './index'

const extensions = basic()
const dropped = (html: string, exts = extensions) => inspectHTML(html, { extensions: exts }).dropped

// An id on links, like a backend's attachment id.
const linkId = defineExtension(() => ({
  name: 'paragraphId',
  attributes: [
    {
      types: ['paragraph'],
      name: 'id',
      default: null,
      validate: (value) => typeof value === 'string',
      parse: (element) => element.getAttribute('data-id') ?? undefined,
      render: (value) => (value ? { 'data-id': String(value) } : null),
    },
  ],
}))

// A leaf node whose element has children (like an <img> wrapper).
const figure = defineExtension(() => ({
  name: 'figure',
  nodes: {
    figure: {
      group: 'block',
      atom: true,
      parseDOM: [{ tag: 'figure' }],
      toDOM: () => ['figure'],
    },
  },
}))

describe('inspectHTML', () => {
  it('returns the same document as fromHTML', () => {
    const html =
      '<h2 class="x">T</h2><p>a <b>b</b> <span>c</span></p><iframe src="https://x"></iframe>'
    expect(inspectHTML(html, { extensions }).doc).toEqual(fromHTML(html, { extensions }))
  })

  it('reports nothing for what the editor writes', () => {
    const html =
      '<h2>T</h2><p>a <strong>b</strong> <em>i</em> <a href="https://example.com">l</a><br>x</p>' +
      '<ul><li><p>1</p></li></ul><ol start="3"><li><p>2</p></li></ol><blockquote><p>q</p></blockquote>'
    const doc = fromHTML(html, { extensions })
    expect(dropped(toHTML(doc, { extensions }))).toEqual([])
  })

  it('tells unwrapped tags from tags lost with their content', () => {
    expect(
      dropped(
        '<p><span>kept</span><font>kept</font></p><div data-video><iframe src="https://v"></iframe></div>' +
          '<script>alert(1)</script><style>p{}</style>',
      ),
    ).toEqual(
      expect.arrayContaining([
        { kind: 'element', name: 'span', count: 1, textKept: true },
        { kind: 'element', name: 'font', count: 1, textKept: true },
        { kind: 'element', name: 'div', count: 1, textKept: false },
        { kind: 'element', name: 'iframe', count: 1, textKept: false },
        { kind: 'element', name: 'script', count: 1, textKept: false },
        { kind: 'element', name: 'style', count: 1, textKept: false },
      ]),
    )
  })

  it('reports a link it drops for its URL, and nothing for its attributes', () => {
    const items = dropped('<p><a href="javascript:alert(1)" onclick="x()">bad</a></p>')
    expect(items).toEqual([{ kind: 'element', name: 'a', count: 1, textKept: true }])
  })

  it('counts attributes and styles that are not written back, most frequent first', () => {
    const items = dropped(
      '<p class="a" style="white-space: pre-wrap; color: red">1</p>' +
        '<p class="b" style="white-space:  pre-wrap">2</p><p data-id="7">3</p>',
    )
    expect(items).toEqual([
      { kind: 'attribute', name: 'class', count: 2 },
      { kind: 'style', name: 'white-space: pre-wrap', count: 2 },
      { kind: 'attribute', name: 'data-id', count: 1 },
      { kind: 'style', name: 'color: red', count: 1 },
    ])
  })

  it('is quiet about what an extension keeps', () => {
    expect(dropped('<p data-id="7">3</p>', [...extensions, linkId()])).toEqual([])
  })

  it('reads styles of unwrapped tags, and align as text-align', () => {
    expect(dropped('<p><span style="color: red">x</span></p>')).toEqual([
      { kind: 'element', name: 'span', count: 1, textKept: true },
      { kind: 'style', name: 'color: red', count: 1 },
    ])
    expect(dropped('<h2 align="center">x</h2>')).toEqual([
      { kind: 'style', name: 'text-align: center', count: 1 },
    ])
  })

  it('skips table sections and what is inside a leaf node', () => {
    expect(dropped('<table><tbody><tr><td>c</td></tr></tbody></table>').map((i) => i.name)).toEqual(
      ['table', 'td', 'tr'],
    )
    expect(
      dropped('<figure><img src="x"><figcaption>c</figcaption></figure>', [
        ...extensions,
        figure(),
      ]),
    ).toEqual([])
  })

  it('reports nothing for empty input', () => {
    expect(dropped('')).toEqual([])
  })
})
