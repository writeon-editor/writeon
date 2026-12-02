import type { DocJSON } from '@writeon/core'
import { DOMParser as PMDOMParser, type TagParseRule } from 'prosemirror-model'
import { type FromHTMLOptions, parseInto, templateFor } from './parse'
import { toHTML } from './render'
import { schemaFor } from './schema'

/** Something in the HTML that the document does not keep. */
export interface DroppedHTML {
  /**
   * `element`: a tag no extension reads. `attribute`: an attribute of a
   * read element that is not written back. `style`: a `style` declaration
   * that is not written back.
   */
  kind: 'element' | 'attribute' | 'style'
  /** Tag name (`iframe`), attribute name (`data-id`) or declaration (`text-align: justify`). */
  name: string
  /** How many times it occurs. */
  count: number
  /**
   * For `element`: whether its text is kept (the tag is unwrapped, as a
   * `<span>`) or lost with it (an `<iframe>`, a `<script>`).
   */
  textKept?: boolean
}

/** What `inspectHTML()` returns. */
export interface InspectHTMLResult {
  /** The same document as `fromHTML()`. */
  doc: DocJSON
  /**
   * What the document does not keep: most frequent first, then elements,
   * attributes and styles, then by name. Empty when nothing is lost.
   */
  dropped: DroppedHTML[]
}

// Tags ProseMirror drops together with their text.
const TEXT_DROPPED = new Set(['head', 'noscript', 'object', 'script', 'style', 'title', 'template'])
// Table sections: the table keeps its rows without them.
const STRUCTURE = new Set(['tbody', 'thead', 'tfoot'])

/**
 * Like `fromHTML()`, and also lists what the document does not keep: tags no
 * extension reads, attributes and `style` declarations that are not written
 * back. Run it over stored HTML before you switch editors, to see what would
 * be lost and which extensions you still need.
 *
 * @example
 * ```ts
 * const { dropped } = inspectHTML(row.body, { extensions })
 * // [{ kind: 'element', name: 'iframe', count: 1, textKept: false },
 * //  { kind: 'style', name: 'text-align: justify', count: 2 }]
 * ```
 */
export function inspectHTML(html: string, options: FromHTMLOptions): InspectHTMLResult {
  const schema = schemaFor(options.extensions)
  const template = templateFor(options)
  template.innerHTML = html

  const doc = parseInto(PMDOMParser.fromSchema(schema), template)

  const dropped = new Map<string, DroppedHTML>()
  const add = (kind: DroppedHTML['kind'], name: string, count: number, textKept?: boolean) => {
    const key = `${kind}\u0000${name}\u0000${textKept ?? ''}`
    const entry = dropped.get(key)
    if (entry) entry.count += count
    else dropped.set(key, { kind, name, count, ...(textKept === undefined ? {} : { textKept }) })
  }

  // Walk the HTML the way the parser does, with only its public rules: an
  // element a rule reads keeps its attributes and styles for the comparison
  // below; one no rule reads is reported; nothing inside a leaf node (an
  // <img>) or a tag dropped with its text (<script>) is looked at.
  const tagRules = PMDOMParser.fromSchema(schema).rules.filter(
    (rule): rule is TagParseRule => 'tag' in rule,
  )
  const before = new Counts()
  const walk = (parent: ParentNode): void => {
    for (const element of Array.from(parent.children)) {
      const tag = element.localName
      const rule = tagRules.find((r) => reads(r, element))
      if (!rule) {
        if (TEXT_DROPPED.has(tag)) {
          add('element', tag, 1, false)
          continue
        }
        // Unwrapped: its children are parsed, and style rules (a colour
        // mark) still read its styles.
        if (!STRUCTURE.has(tag)) add('element', tag, 1, (element.textContent ?? '').trim() !== '')
        before.readStyles(element)
        walk(element)
        continue
      }
      before.read(element)
      const type = rule.node ? schema.nodes[rule.node] : undefined
      if (!type?.isLeaf) walk(element)
    }
  }
  walk(template.content)

  // What the document writes back, read the same way.
  const out = templateFor(options)
  out.innerHTML = toHTML(doc, { extensions: options.extensions })
  const after = new Counts()
  for (const element of elements(out.content)) after.read(element)

  for (const [name, count] of before.attributes) {
    const lost = count - (after.attributes.get(name) ?? 0)
    if (lost > 0) add('attribute', name, lost)
  }
  for (const [name, count] of before.styles) {
    const lost = count - (after.styles.get(name) ?? 0)
    if (lost > 0) add('style', name, lost)
  }

  const order = { element: 0, attribute: 1, style: 2 }
  const list = [...dropped.values()].sort(
    (a, b) =>
      b.count - a.count ||
      order[a.kind] - order[b.kind] ||
      (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
  )
  return { doc, dropped: list }
}

/** Whether `rule` takes `element` (same test as ProseMirror, without its context). */
function reads(rule: TagParseRule, element: Element): boolean {
  if (rule.ignore || !element.matches(rule.tag)) return false
  if (rule.namespace !== undefined && element.namespaceURI !== rule.namespace) return false
  return !rule.getAttrs || rule.getAttrs(element as HTMLElement) !== false
}

function* elements(root: ParentNode): Generator<Element> {
  for (const child of Array.from(root.children)) {
    yield child
    yield* elements(child)
  }
}

/** Attribute names and `style` declarations, counted. */
class Counts {
  readonly attributes = new Map<string, number>()
  readonly styles = new Map<string, number>()

  read(element: Element): void {
    for (const { name, value } of Array.from(element.attributes)) {
      // The old align="center" is written back as text-align.
      if (name === 'align') bump(this.styles, `text-align: ${value.trim().toLowerCase()}`)
      else if (name !== 'style') bump(this.attributes, name)
    }
    this.readStyles(element)
  }

  readStyles(element: Element): void {
    for (const declaration of (element.getAttribute('style') ?? '').split(';')) {
      const colon = declaration.indexOf(':')
      if (colon < 0) continue
      const prop = declaration.slice(0, colon).trim().toLowerCase()
      const value = declaration
        .slice(colon + 1)
        .trim()
        .replace(/\s+/g, ' ')
      if (prop && value) bump(this.styles, `${prop}: ${value}`)
    }
  }
}

function bump(map: Map<string, number>, key: string): void {
  map.set(key, (map.get(key) ?? 0) + 1)
}
