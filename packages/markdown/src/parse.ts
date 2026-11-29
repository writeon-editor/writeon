import {
  DEFAULT_PROTOCOLS,
  type DocJSON,
  isAllowedUrl,
  type NodeJSON,
  SCHEMA_VERSION,
} from '@mfsv-rte/core'
import type { Extension } from '@mfsv-rte/core/extension'
import { Lexer, type Token, type Tokens } from 'marked'
import type { Mark, NodeType, Node as PMNode, Schema } from 'prosemirror-model'
import { decodeEntities } from './entities'
import { schemaFor } from './schema'

/** Helpers passed to custom rules, so a rule can convert nested tokens. */
export interface MarkdownParseContext {
  /** The schema built from the extensions. */
  readonly schema: Schema
  /** Convert block-level tokens. */
  blocks(tokens: readonly Token[]): PMNode[]
  /** Convert inline tokens, adding `marks` to every text node. */
  inline(tokens: readonly Token[], marks?: readonly Mark[]): PMNode[]
}

/**
 * Convert one marked token. Return the nodes to insert (block nodes for a
 * block token, inline nodes for an inline token), or `null` to fall back to
 * the built-in handling.
 */
export type MarkdownRule = (token: Token, context: MarkdownParseContext) => PMNode[] | null

/** Options for `fromMarkdown()`. */
export interface FromMarkdownOptions {
  /** The same extensions the editor uses. */
  extensions: readonly Extension[]
  /** Custom handling per marked token type (e.g. `table`, `image`), checked before the built-ins. */
  rules?: Readonly<Record<string, MarkdownRule>>
  /** Longest accepted input, in characters. Default 1,000,000; longer input throws. */
  maxLength?: number
}

/**
 * Turn Markdown (CommonMark + GitHub tables, strikethrough, autolinks) into a
 * document. Works without a DOM, in the browser and on a server.
 *
 * Raw HTML in the Markdown never becomes markup: it is kept as plain text.
 * Links with unsafe protocols lose the link and keep their text. Anything the
 * extensions' schema cannot hold degrades to plain content (a fenced code
 * block becomes code-formatted text when there is no code block node, an
 * image becomes its alt text, a horizontal rule is dropped).
 *
 * @example
 * ```ts
 * const { fromMarkdown } = await import('@mfsv-rte/markdown')
 * editor.setContent(fromMarkdown('# Title\n\nHello **world**', { extensions }))
 * ```
 */
export function fromMarkdown(markdown: string, options: FromMarkdownOptions): DocJSON {
  const doc = markdownToNode(markdown, schemaFor(options.extensions), options)
  const json = doc.toJSON() as { content?: NodeJSON[] }
  return { type: 'doc', schemaVersion: SCHEMA_VERSION, content: json.content ?? [] }
}

/** @internal Parse Markdown into a ProseMirror document for a given schema. */
export function markdownToNode(
  markdown: string,
  schema: Schema,
  options: Omit<FromMarkdownOptions, 'extensions'> = {},
): PMNode {
  const maxLength = options.maxLength ?? 1_000_000
  if (markdown.length > maxLength) {
    throw new RangeError(`[mfsv-rte] Markdown is longer than maxLength (${maxLength}).`)
  }
  const rules = options.rules ?? {}
  const { nodes, marks } = schema
  const linkSpec = marks.link?.spec as { protocols?: readonly string[] } | undefined
  const protocols = linkSpec?.protocols ?? DEFAULT_PROTOCOLS

  const create = (type: NodeType | undefined, attrs: object | null, content: PMNode[]) => {
    if (!type) return null
    try {
      // Drop marks the node does not allow (e.g. bold inside a code block).
      const allowed = type.inlineContent
        ? content.map((child) => child.mark(type.allowedMarks(child.marks)))
        : content
      return type.createAndFill(attrs, allowed)
    } catch {
      // An attribute the schema rejects (e.g. a heading level it does not offer).
      return null
    }
  }

  // A paragraph that is only [[kind]] or [[kind {json}]] is a custom block,
  // when the schema has embeds and the kind and props fit.
  const EMBED = /^\[\[([a-z0-9_-]{1,64})(?:\s+(\{.*\}))?\]\]$/i
  const embedBlock = (raw: string): PMNode | null => {
    const type = nodes.embed
    const match = type ? EMBED.exec(raw.trim()) : null
    if (!type || !match) return null
    try {
      const props = match[2] ? (JSON.parse(match[2]) as unknown) : {}
      const node = type.create({ kind: match[1], props })
      const validateAttrs = type.spec.validateAttrs as ((a: unknown) => string | null) | undefined
      return validateAttrs?.(node.attrs) ? null : node
    } catch {
      return null
    }
  }

  const textNodes = (text: string, active: readonly Mark[]): PMNode[] =>
    text === '' ? [] : [schema.text(text, active)]

  const paragraph = (content: PMNode[]): PMNode[] => {
    const node = create(nodes.paragraph, null, content)
    return node ? [node] : []
  }

  // Multi-line plain text: lines joined with hard breaks when the schema has them.
  const lines = (text: string, active: readonly Mark[]): PMNode[] => {
    const out: PMNode[] = []
    text.split('\n').forEach((line, i) => {
      if (i > 0)
        out.push(...(nodes.hardBreak ? [nodes.hardBreak.create()] : textNodes(' ', active)))
      out.push(...textNodes(line, active))
    })
    return out
  }

  const context: MarkdownParseContext = {
    schema,
    blocks: (tokens) => tokens.flatMap(block),
    inline: (tokens, active = []) => tokens.flatMap((token) => inline(token, active)),
  }

  function inline(token: Token, active: readonly Mark[]): PMNode[] {
    const custom = rules[token.type]?.(token, context)
    if (custom) return custom
    const children = (mark: Mark | undefined): PMNode[] =>
      context.inline((token as Tokens.Generic).tokens ?? [], mark ? mark.addToSet(active) : active)

    switch (token.type) {
      case 'text':
        return token.tokens
          ? children(undefined)
          : // A soft line break inside a paragraph renders as a space.
            textNodes(decodeEntities(token.text).replace(/\n/g, ' '), active)
      case 'escape':
        return textNodes(token.text, active)
      case 'strong':
        return children(marks.bold?.create())
      case 'em':
        return children(marks.italic?.create())
      case 'del':
        return children(marks.strike?.create())
      case 'codespan':
        return textNodes(token.text, marks.code ? marks.code.create().addToSet(active) : active)
      case 'link': {
        const href = decodeEntities(token.href)
        const safe = marks.link && isAllowedUrl(href, protocols)
        const title = token.title ? decodeEntities(token.title) : null
        return children(safe ? marks.link?.create({ href, title }) : undefined)
      }
      case 'image':
        return textNodes(decodeEntities(token.text), active)
      case 'br':
        return nodes.hardBreak ? [nodes.hardBreak.create()] : textNodes(' ', active)
      case 'html':
        // Never markup: raw HTML stays visible as the text it is.
        return textNodes(token.text.replace(/\n/g, ' '), active)
      case 'checkbox':
        return []
      default: {
        const generic = token as Tokens.Generic
        if (generic.tokens) return children(undefined)
        return typeof generic.text === 'string' ? textNodes(generic.text, active) : []
      }
    }
  }

  function block(token: Token): PMNode[] {
    const custom = rules[token.type]?.(token, context)
    if (custom) return custom

    switch (token.type) {
      case 'space':
      case 'def':
        return []
      case 'paragraph': {
        const embed = embedBlock(token.raw)
        if (embed) return [embed]
        const images = imagesOnly(token.tokens ?? [])
        return images ?? paragraph(context.inline(token.tokens ?? []))
      }
      case 'text':
        // Text directly inside a tight list item.
        return paragraph(token.tokens ? context.inline(token.tokens) : inline(token, []))
      case 'heading': {
        const content = context.inline(token.tokens ?? [])
        const node = create(nodes.heading, { level: token.depth }, content)
        return node ? [node] : paragraph(content)
      }
      case 'blockquote': {
        const content = context.blocks(token.tokens ?? [])
        const node = create(nodes.blockquote, null, content)
        return node ? [node] : content
      }
      case 'list':
        return list(token as Tokens.List)
      case 'code': {
        const lang = token.lang ? String(token.lang).split(/\s/)[0] : null
        const node = nodes.codeBlock
          ? create(nodes.codeBlock, { language: lang || null }, textNodes(token.text, []))
          : null
        if (node) return [node]
        return paragraph(lines(token.text, marks.code ? [marks.code.create()] : []))
      }
      case 'hr': {
        const node = create(nodes.horizontalRule, null, [])
        return node ? [node] : []
      }
      case 'html':
        // Never markup: raw HTML stays visible as the text it is.
        return paragraph(lines(token.text.replace(/\n+$/, ''), []))
      case 'table': {
        const table = token as Tokens.Table
        const built = buildTable(table)
        if (built) return [built]
        // Without a table node, keep the content: one paragraph per row.
        const row = (cells: Tokens.TableCell[]): PMNode[] =>
          paragraph(
            cells.flatMap((cell, i) => [
              ...(i > 0 ? textNodes(' | ', []) : []),
              ...context.inline(cell.tokens),
            ]),
          )
        return [...row(table.header), ...table.rows.flatMap(row)]
      }
      default: {
        const generic = token as Tokens.Generic
        if (generic.tokens) return paragraph(context.inline(generic.tokens))
        return typeof generic.text === 'string' ? paragraph(lines(generic.text, [])) : []
      }
    }
  }

  function buildTable(token: Tokens.Table): PMNode | null {
    const { table, tableRow, tableCell, tableHeader } = nodes
    if (!table || !tableRow || !tableCell || !tableHeader) return null
    const row = (cells: Tokens.TableCell[], type: NodeType): PMNode | null =>
      create(
        tableRow,
        null,
        cells.flatMap((cell) => {
          const node = create(type, null, paragraph(context.inline(cell.tokens)))
          return node ? [node] : []
        }),
      )
    const rows = [
      row(token.header, tableHeader),
      ...token.rows.map((cells) => row(cells, tableCell)),
    ]
    if (rows.some((r) => r === null)) return null
    return create(table, null, rows as PMNode[])
  }

  // A paragraph holding only images (a common Markdown idiom) becomes image
  // nodes when the schema has a block image; otherwise images become alt text.
  function imagesOnly(tokens: readonly Token[]): PMNode[] | null {
    const image = nodes.image
    if (!image) return null
    const found = tokens.filter((t) => t.type === 'image') as Tokens.Image[]
    const rest = tokens.filter((t) => t.type !== 'image')
    if (found.length === 0 || !rest.every((t) => t.type === 'text' && t.text.trim() === ''))
      return null
    const out: PMNode[] = []
    for (const token of found) {
      try {
        const node = image.create({
          src: decodeEntities(token.href),
          // Empty alt reads as "not described yet", never as decorative by accident.
          alt: token.text ? decodeEntities(token.text) : null,
          title: token.title ? decodeEntities(token.title) : null,
        })
        node.check() // the schema decides which sources are safe
        out.push(node)
      } catch {
        out.push(...paragraph(textNodes(decodeEntities(token.text), [])))
      }
    }
    return out
  }

  function list(token: Tokens.List): PMNode[] {
    // A list where every item has a checkbox is a task list, when the schema has one.
    if (
      !token.ordered &&
      nodes.taskList &&
      nodes.taskItem &&
      token.items.every((item) => item.task)
    ) {
      const taskItems = token.items.map((item) =>
        create(nodes.taskItem, { checked: item.checked === true }, context.blocks(item.tokens)),
      )
      if (taskItems.every((item): item is PMNode => item !== null)) {
        const node = create(nodes.taskList, null, taskItems)
        if (node) return [node]
      }
    }
    const items = token.items.map((item) => {
      const content = context.blocks(item.tokens)
      return create(nodes.listItem, null, content) ?? content
    })
    const type = token.ordered ? nodes.orderedList : nodes.bulletList
    const attrs = token.ordered
      ? { order: typeof token.start === 'number' ? token.start : 1 }
      : null
    const listItems = items.filter((item): item is PMNode => !Array.isArray(item))
    if (listItems.length === items.length) {
      const node = create(type, attrs, listItems)
      if (node) return [node]
    }
    // No list nodes in the schema: keep the items' content as plain blocks.
    return items.flatMap((item) => (Array.isArray(item) ? item : contentOf(item)))
  }

  const content = context.blocks(new Lexer({ gfm: true }).lex(markdown))
  const doc = schema.topNodeType.createAndFill(null, content)
  if (!doc) throw new TypeError('[mfsv-rte] Could not build a document from the Markdown.')
  doc.check()
  return doc
}

function contentOf(node: PMNode): PMNode[] {
  const out: PMNode[] = []
  node.forEach((child) => {
    out.push(child)
  })
  return out
}
