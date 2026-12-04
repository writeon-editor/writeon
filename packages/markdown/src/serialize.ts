import { DEFAULT_PROTOCOLS, type DocJSON, isAllowedUrl } from '@writeon/core'
import { docFromJSON, type Extension } from '@writeon/core/extension'
import type { Mark, Node as PMNode } from 'prosemirror-model'
import { schemaFor } from './schema'

/** Helpers passed to custom node serializers. */
export interface MarkdownSerializeContext {
  /** Serialize a node's block children, separated by blank lines. */
  blocks(node: PMNode): string
  /** Serialize a textblock's inline content. */
  inline(node: PMNode): string
}

/** Delimiters written around text that has this mark. */
export interface MarkdownMarkSerializer {
  /** Text written before the marked text, or a function computing it from the mark. */
  open: string | ((mark: Mark) => string)
  /** Text written after the marked text, or a function computing it from the mark (e.g. a link's `](href)`). */
  close: string | ((mark: Mark) => string)
}

/** Options for `toMarkdown()`. */
export interface ToMarkdownOptions {
  /** The same extensions the editor uses. */
  extensions: readonly Extension[]
  /** Custom output per node type name, checked before the built-ins. */
  nodes?: Readonly<Record<string, (node: PMNode, context: MarkdownSerializeContext) => string>>
  /** Custom delimiters per mark name, checked before the built-ins. */
  marks?: Readonly<Record<string, MarkdownMarkSerializer>>
}

const BUILT_IN_MARKS: Readonly<Record<string, MarkdownMarkSerializer>> = {
  bold: { open: '**', close: '**' },
  // `*`, not `_`: underscores do not work inside words.
  italic: { open: '*', close: '*' },
  strike: { open: '~~', close: '~~' },
  // Markdown has no underline; the text is kept without it.
  underline: { open: '', close: '' },
}

/**
 * Write a document as Markdown (CommonMark + GitHub strikethrough). Works
 * without a DOM. Text is escaped so it reads back as the same text, never as
 * formatting or HTML. Formatting Markdown cannot express (underline) is left
 * out and its text kept; links with unsafe protocols keep only their text.
 *
 * @example
 * ```ts
 * const { toMarkdown } = await import('@writeon/markdown')
 * const markdown = toMarkdown(editor.getJSON(), { extensions })
 * ```
 */
export function toMarkdown(doc: DocJSON, options: ToMarkdownOptions): string {
  const schema = schemaFor(options.extensions)
  const linkSpec = schema.marks.link?.spec as { protocols?: readonly string[] } | undefined
  const protocols = linkSpec?.protocols ?? DEFAULT_PROTOCOLS
  const root = docFromJSON(schema, doc)

  const context: MarkdownSerializeContext = { blocks, inline: (node) => inline(node) }

  function blocks(parent: PMNode): string {
    const out: string[] = []
    let previous: PMNode | null = null
    let alternate = false
    parent.forEach((child) => {
      // Two lists of the same kind in a row would merge when read back;
      // switching the marker keeps them apart.
      alternate = previous?.type === child.type && isList(child) ? !alternate : false
      const text = block(child, alternate)
      if (text !== '') out.push(text)
      previous = child
    })
    return out.join('\n\n')
  }

  function block(node: PMNode, alternate = false): string {
    const custom = options.nodes?.[node.type.name]
    if (custom) return custom(node, context)
    switch (node.type.name) {
      case 'paragraph':
        return inline(node)
      case 'heading':
        // A trailing " #" would be read as the optional closing sequence.
        return `${'#'.repeat(clampLevel(node.attrs.level))} ${inline(node, { singleLine: true }).replace(/ (#+)$/, ' \\$1')}`
      case 'blockquote':
        return prefixLines(blocks(node), '> ', '>')
      case 'bulletList':
        return listItems(node, () => (alternate ? '* ' : '- '))
      case 'taskList':
        return listItems(node, (i) => {
          const checked = node.child(i).attrs.checked === true
          return `${alternate ? '*' : '-'} [${checked ? 'x' : ' '}] `
        })
      case 'orderedList': {
        const start = Number(node.attrs.order ?? 1)
        return listItems(node, (i) => `${start + i}${alternate ? ')' : '.'} `)
      }
      case 'codeBlock': {
        const fence = '`'.repeat(Math.max(3, longestRun(node.textContent, '`') + 1))
        const lang = String(node.attrs.language ?? '').replace(/[`\s]/g, '')
        return `${fence}${lang}\n${node.textContent}\n${fence}`
      }
      case 'horizontalRule':
        return '---'
      case 'table':
        return tableMarkdown(node)
      case 'image': {
        const src = String(node.attrs.src ?? '')
        const alt = escapeText(String(node.attrs.alt ?? ''), false)
        const title = node.attrs.title
          ? ` "${String(node.attrs.title).replace(/["\\]/g, '\\$&')}"`
          : ''
        return `![${alt}](${linkDestination(src)}${title})`
      }
      case 'video': {
        // A link to the video's page: Markdown has no players.
        const link = (
          node.type.spec.markdownLink as
            | ((n: PMNode) => { text: string; href: string } | null)
            | undefined
        )?.(node)
        return link ? `[${escapeText(link.text, false)}](${linkDestination(link.href)})` : ''
      }
      case 'embed': {
        // A custom block: [[kind]] or [[kind {"key":"value"}]].
        const props = node.attrs.props as Record<string, unknown> | null
        const json = props && Object.keys(props).length > 0 ? ` ${JSON.stringify(props)}` : ''
        return `[[${String(node.attrs.kind)}${json}]]`
      }
      default:
        return node.isTextblock ? inline(node) : blocks(node)
    }
  }

  // GitHub table. Markdown cannot express merged cells or several blocks in a
  // cell: a merged cell is written once followed by empty cells, and blocks
  // in a cell are joined with spaces. The first row is always the header row.
  function tableMarkdown(table: PMNode): string {
    const rows: string[][] = []
    table.forEach((row) => {
      const cells: string[] = []
      row.forEach((cell) => {
        const parts: string[] = []
        cell.forEach((child) => {
          parts.push(child.isTextblock ? inline(child, { singleLine: true }) : child.textContent)
        })
        cells.push(parts.join(' ').trim())
        for (let i = 1; i < Number(cell.attrs.colspan ?? 1); i++) cells.push('')
      })
      rows.push(cells)
    })
    const width = Math.max(1, ...rows.map((cells) => cells.length))
    const line = (cells: string[]): string =>
      `| ${Array.from({ length: width }, (_, i) => cells[i] ?? '').join(' | ')} |`
    const [head = [], ...body] = rows
    return [line(head), line(Array(width).fill('---')), ...body.map(line)].join('\n')
  }

  function listItems(list: PMNode, marker: (index: number) => string): string {
    // Tight unless an item holds more than one paragraph.
    let tight = true
    list.forEach((item) => {
      let paragraphs = 0
      item.forEach((child) => {
        if (!isList(child)) paragraphs++
      })
      if (paragraphs > 1) tight = false
    })
    const items: string[] = []
    list.forEach((item, _offset, index) => {
      const prefix = marker(index)
      const parts: string[] = []
      item.forEach((child) => {
        parts.push(block(child))
      })
      const body = parts.join(tight ? '\n' : '\n\n')
      // Continuation lines align with the item's content, after the marker
      // (and not after a task checkbox, which is part of the content).
      const indent = ' '.repeat(/^\S+ /.exec(prefix)?.[0].length ?? prefix.length)
      items.push(prefix + prefixLines(body, indent, '').slice(indent.length))
    })
    return items.join(tight ? '\n' : '\n\n')
  }

  function inline(parent: PMNode, { singleLine = false } = {}): string {
    let out = ''
    const open: { mark: Mark; close: string }[] = []

    const closeTo = (keep: number): void => {
      if (open.length <= keep) return
      // Delimiters must touch the text: move trailing spaces outside them.
      const trailing = /[ \t]+$/.exec(out)?.[0] ?? ''
      out = out.slice(0, out.length - trailing.length)
      while (open.length > keep) out += open.pop()?.close ?? ''
      out += trailing
    }

    parent.forEach((child) => {
      const marks = child.marks.filter((mark) => mark.type.name !== 'code')
      let keep = 0
      while (
        keep < open.length &&
        keep < marks.length &&
        marks[keep]?.eq(open[keep]?.mark as Mark)
      ) {
        keep++
      }
      closeTo(keep)

      let text: string
      if (child.isText) {
        const raw = child.text ?? ''
        text = child.marks.some((mark) => mark.type.name === 'code')
          ? codeSpan(raw)
          : escapeText(raw, out === '' || out.endsWith('\n'))
      } else if (child.type.name === 'hardBreak') {
        text = singleLine ? ' ' : '\\\n'
      } else {
        const custom = options.nodes?.[child.type.name]
        text = custom ? custom(child, context) : escapeText(child.textContent, false)
      }

      if (keep < marks.length) {
        // Leading spaces go before the opening delimiters.
        const leading = /^[ \t]+/.exec(text)?.[0] ?? ''
        out += leading
        text = text.slice(leading.length)
        for (let i = keep; i < marks.length; i++) {
          const mark = marks[i] as Mark
          const [before, after] = delimiters(mark)
          out += before
          open.push({ mark, close: after })
        }
      }
      out += text
    })
    closeTo(0)
    return out
  }

  function delimiters(mark: Mark): [string, string] {
    const custom = options.marks?.[mark.type.name] ?? BUILT_IN_MARKS[mark.type.name]
    if (custom) {
      const pick = (d: string | ((m: Mark) => string)): string =>
        typeof d === 'string' ? d : d(mark)
      return [pick(custom.open), pick(custom.close)]
    }
    if (mark.type.name === 'link') {
      const href = String(mark.attrs.href ?? '')
      if (!isAllowedUrl(href, protocols)) return ['', '']
      const title = mark.attrs.title
        ? ` "${String(mark.attrs.title).replace(/["\\]/g, '\\$&')}"`
        : ''
      return ['[', `](${linkDestination(href)}${title})`]
    }
    // An unknown mark without a serializer: keep the text.
    return ['', '']
  }

  return blocks(root)
}

function isList(node: PMNode): boolean {
  return ['bulletList', 'orderedList', 'taskList'].includes(node.type.name)
}

function clampLevel(level: unknown): number {
  const n = Number(level)
  return Number.isInteger(n) ? Math.min(6, Math.max(1, n)) : 1
}

function prefixLines(text: string, prefix: string, emptyPrefix: string): string {
  return text
    .split('\n')
    .map((line) => (line === '' ? emptyPrefix : prefix + line))
    .join('\n')
}

function longestRun(text: string, char: string): number {
  let longest = 0
  let current = 0
  for (const c of text) {
    current = c === char ? current + 1 : 0
    if (current > longest) longest = current
  }
  return longest
}

function codeSpan(text: string): string {
  const fence = '`'.repeat(longestRun(text, '`') + 1)
  // A space keeps a backtick at either end from joining the fence.
  const pad = /^`|`$/.test(text) || /^ .* $/.test(text) ? ' ' : ''
  return `${fence}${pad}${text.replace(/\n/g, ' ')}${pad}${fence}`
}

function linkDestination(href: string): string {
  // Line breaks cannot appear in a destination at all.
  const url = href.replace(/[\r\n]/g, (c) => (c === '\n' ? '%0A' : '%0D'))
  // Spaces and angle brackets need the <...> form; otherwise escape parentheses.
  return /[\s<>]/.test(url) ? `<${url.replace(/[<>\\]/g, '\\$&')}>` : url.replace(/[()\\]/g, '\\$&')
}

/**
 * Escape text so Markdown reads it back literally. Inline syntax is escaped
 * everywhere; block syntax only where a line starts.
 */
function escapeText(text: string, atLineStart: boolean): string {
  let out = text
    .replace(/\n/g, ' ')
    .replace(/[\\`*_[\]<>~|]/g, '\\$&')
    // Only an ampersand that would start a character reference.
    .replace(/&(?=#?[a-zA-Z\d]+;)/g, '\\&')
    // GitHub would turn these into links: www.x, https://x, a@b.c
    .replace(/\b(www)\./gi, '$1\\.')
    .replace(/:(?=\/\/)/g, '\\:')
    .replace(/@/g, '\\@')
  if (atLineStart) {
    // Leading whitespace is not preserved by Markdown, and four spaces would start a code block.
    out = out.replace(/^[ \t]+/, '')
    out = out.replace(/^([#>+=:-])/, '\\$1').replace(/^(\d+)([.)])/, '$1\\$2')
  }
  return out
}
