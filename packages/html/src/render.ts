import { type DocJSON, isAllowedUrl } from '@writeon/core'
import { docFromJSON, type Extension } from '@writeon/core/extension'
import type { DOMOutputSpec, Fragment, Mark, Node as PMNode } from 'prosemirror-model'
import { linkProtocols, schemaFor } from './schema'

/** Options for `toHTML()`. */
export interface ToHTMLOptions {
  /** The same extensions the editor uses. */
  extensions: readonly Extension[]
  /**
   * Allowed protocols for `href`/`src`. Default: those of the `link()` extension in
   * `extensions` (`link({ protocols })`), or http, https, mailto and tel.
   */
  urls?: {
    /** Allowed URL protocols, without the colon. */
    protocols?: readonly string[]
  }
}

const TAG_NAME = /^[a-z][a-z0-9-]*$/i
const ATTR_NAME = /^[a-z][a-z0-9_.:-]*$/i
const VOID_TAGS = new Set(['br', 'hr', 'img', 'input', 'wbr', 'col', 'source', 'track'])
const URL_ATTRS = new Set(['href', 'src', 'action', 'formaction', 'poster', 'cite', 'xlink:href'])
const BLOCKED_ATTRS = new Set(['srcdoc', 'srcset'])

/**
 * The only CSS a document can carry: alignment, a font family, a colour and a
 * background colour, each with a strict value pattern. Extensions such as
 * `textAlign()`, `fontFamily()`, `textColor()` and `highlight()` render these;
 * anything else is dropped.
 */
const SAFE_STYLES: Readonly<Record<string, RegExp>> = {
  'text-align': /^(left|center|right|justify)$/,
  'font-family': /^[\w\s,'"-]{1,200}$/,
  color: /^(#[0-9a-f]{3,8}|var\(--[\w-]{1,64}\))$/i,
  'background-color': /^(#[0-9a-f]{3,8}|var\(--[\w-]{1,64}\))$/i,
}

function safeStyle(style: string): string {
  const kept: string[] = []
  for (const declaration of style.split(';')) {
    const colon = declaration.indexOf(':')
    if (colon < 0) continue
    const property = declaration.slice(0, colon).trim().toLowerCase()
    const value = declaration.slice(colon + 1).trim()
    if (SAFE_STYLES[property]?.test(value)) kept.push(`${property}: ${value}`)
  }
  return kept.join('; ')
}

/**
 * Render a document to an HTML string without a DOM, in the browser, in Node
 * or during SSR. Safe by construction: only tags produced by the schema are
 * emitted, all text and attribute values are escaped, event handlers are
 * never written, `style` keeps only alignment, font family, colour and
 * background colour declarations with strict values, and URLs are checked again. A
 * document that does not fit the schema throws; on a server, run untrusted
 * input through `validate()` from `@writeon/server` first.
 *
 * @example
 * ```ts
 * const html = toHTML(editor.getJSON(), { extensions })
 * ```
 */
export function toHTML(doc: DocJSON, options: ToHTMLOptions): string {
  const schema = schemaFor(options.extensions)
  const protocols = options.urls?.protocols ?? linkProtocols(schema)
  const node = docFromJSON(schema, doc)

  const renderSpec = (spec: DOMOutputSpec): [string] | [string, string] => {
    if (typeof spec === 'string') return [escapeText(spec)]
    if (!Array.isArray(spec)) {
      throw new TypeError('[writeon] toHTML only supports array output specs (no DOM nodes).')
    }
    const [tag, ...rest] = spec as readonly unknown[]
    if (typeof tag !== 'string' || !TAG_NAME.test(tag)) {
      throw new TypeError(`[writeon] Refusing to render tag ${JSON.stringify(tag)}.`)
    }
    let attrs = ''
    const first = rest[0]
    if (first && typeof first === 'object' && !Array.isArray(first)) {
      rest.shift()
      attrs = renderAttrs(first as Record<string, unknown>, protocols)
    }
    const isVoid = VOID_TAGS.has(tag.toLowerCase())
    let before = `<${tag}${attrs}>`
    let after: string | null = null
    for (const child of rest) {
      if (child === 0) {
        if (after !== null || isVoid) throw new TypeError('[writeon] Invalid content hole in spec.')
        after = ''
        continue
      }
      const part = renderSpec(child as DOMOutputSpec)
      if (after === null) {
        before += part[0]
        if (part.length === 2) after = part[1]
      } else {
        if (part.length === 2) throw new TypeError('[writeon] Spec has more than one content hole.')
        after += part[0]
      }
    }
    const close = isVoid ? '' : `</${tag}>`
    return after === null ? [before + close] : [before, after + close]
  }

  const renderNode = (n: PMNode): string => {
    if (n.isText) return escapeText(n.text ?? '')
    const toDOM = n.type.spec.toDOM
    if (!toDOM) throw new TypeError(`[writeon] Node "${n.type.name}" has no toDOM.`)
    const parts = renderSpec(toDOM(n))
    return parts.length === 2 ? parts[0] + renderFragment(n.content) + parts[1] : parts[0]
  }

  const renderMark = (mark: Mark, inline: boolean): [string, string] => {
    const toDOM = mark.type.spec.toDOM
    if (!toDOM) throw new TypeError(`[writeon] Mark "${mark.type.name}" has no toDOM.`)
    const parts = renderSpec(toDOM(mark, inline))
    if (parts.length !== 2)
      throw new TypeError(`[writeon] Mark "${mark.type.name}" needs a content hole.`)
    return parts
  }

  // Same grouping as ProseMirror's DOMSerializer: adjacent text that shares a
  // mark is wrapped once, so a link split by bold stays one <a>.
  const renderFragment = (fragment: Fragment): string => {
    let out = ''
    const open: { mark: Mark; close: string }[] = []
    fragment.forEach((child) => {
      const marks = child.marks
      let keep = 0
      while (
        keep < open.length &&
        keep < marks.length &&
        marks[keep]?.eq(open[keep]?.mark as Mark)
      ) {
        keep++
      }
      while (open.length > keep) out += open.pop()?.close ?? ''
      for (let i = keep; i < marks.length; i++) {
        const mark = marks[i] as Mark
        const [before, close] = renderMark(mark, child.isInline)
        out += before
        open.push({ mark, close })
      }
      out += renderNode(child)
    })
    while (open.length > 0) out += open.pop()?.close ?? ''
    return out
  }

  return renderFragment(node.content)
}

function renderAttrs(attrs: Record<string, unknown>, protocols: readonly string[]): string {
  let out = ''
  for (const [name, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue
    const lower = name.toLowerCase()
    if (!ATTR_NAME.test(name) || lower.startsWith('on') || BLOCKED_ATTRS.has(lower)) continue
    let text = value === true ? '' : String(value)
    if (URL_ATTRS.has(lower) && !isAllowedUrl(text, protocols)) continue
    if (lower === 'style') {
      text = safeStyle(text)
      if (!text) continue
    }
    out += value === true ? ` ${name}` : ` ${name}="${escapeAttr(text)}"`
  }
  return out
}

function escapeText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function escapeAttr(text: string): string {
  return escapeText(text).replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}
