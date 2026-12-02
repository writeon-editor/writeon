/**
 * The individual extensions behind the `basic()` preset (paragraph, heading,
 * lists, marks, link, history…), for picking them one by one.
 *
 * @packageDocumentation
 * @module @writeon/core/extensions
 */

import { history as pmHistory } from 'prosemirror-history'
import { InputRule, undoInputRule, wrappingInputRule } from 'prosemirror-inputrules'
import type { MarkSpec } from 'prosemirror-model'
import { splitListItem } from 'prosemirror-schema-list'
import {
  insertHardBreak,
  liftListItem,
  redo,
  setParagraph,
  sinkListItem,
  toggleBlockquote,
  toggleBold,
  toggleBulletList,
  toggleCode,
  toggleHeading,
  toggleItalic,
  toggleOrderedList,
  toggleStrike,
  toggleUnderline,
  undo,
} from '../commands'
import { defineExtension } from '../extension'
import { markInputRule } from '../input-rules'
import type { Command, Extension, HeadingLevel } from '../types'
import { DEFAULT_PROTOCOLS, isAllowedUrl } from '../url'

// Patterns for markdown-style shortcuts. Group 1 is the delimited part, group 2
// the text. `(?:^|[^x])` replaces lookbehind, which Safari < 16.4 lacks.
const BOLD_STARS = /(?:^|[^*])(\*\*([^*\s](?:[^*]*[^*\s])?)\*\*)$/
const BOLD_UNDERSCORES = /(?:^|[^_\w])(__([^_\s](?:[^_]*[^_\s])?)__)$/
const ITALIC_STAR = /(?:^|[^*])(\*([^*\s](?:[^*]*[^*\s])?)\*)$/
const ITALIC_UNDERSCORE = /(?:^|[^_\w])(_([^_\s](?:[^_]*[^_\s])?)_)$/
const STRIKE = /(?:^|[^~])(~~([^~\s](?:[^~]*[^~\s])?)~~)$/
const CODE = /(?:^|[^`])(`([^`]+)`)$/

// --- marks ----------------------------------------------------------------

/** Bold text. `Mod-b`, `**text**` or `__text__`. */
export const bold: () => Extension = defineExtension(() => ({
  name: 'bold',
  marks: {
    bold: {
      parseDOM: [
        { tag: 'strong' },
        // Google Docs wraps everything in <b style="font-weight:normal">.
        {
          tag: 'b',
          getAttrs: (node) => (node as HTMLElement).style.fontWeight !== 'normal' && null,
        },
        { style: 'font-weight=400', clearMark: (m) => m.type.name === 'bold' },
        { style: 'font-weight', getAttrs: (v) => /^(bold(er)?|[5-9]\d{2,})$/.test(v) && null },
      ],
      toDOM: () => ['strong', 0],
    },
  },
  keymap: () => ({ 'Mod-b': toggleBold(), 'Mod-B': toggleBold() }),
  inputRules: ({ schema }) => {
    const type = schema.marks.bold
    return type ? [markInputRule(BOLD_STARS, type), markInputRule(BOLD_UNDERSCORES, type)] : []
  },
}))

/** Italic text. `Mod-i`, `*text*` or `_text_`. */
export const italic: () => Extension = defineExtension(() => ({
  name: 'italic',
  marks: {
    italic: {
      parseDOM: [
        { tag: 'em' },
        { tag: 'i' },
        { style: 'font-style=italic' },
        { style: 'font-style=normal', clearMark: (m) => m.type.name === 'italic' },
      ],
      toDOM: () => ['em', 0],
    },
  },
  keymap: () => ({ 'Mod-i': toggleItalic(), 'Mod-I': toggleItalic() }),
  inputRules: ({ schema }) => {
    const type = schema.marks.italic
    return type ? [markInputRule(ITALIC_STAR, type), markInputRule(ITALIC_UNDERSCORE, type)] : []
  },
}))

/** Underlined text. `Mod-u`. */
export const underline: () => Extension = defineExtension(() => ({
  name: 'underline',
  marks: {
    underline: {
      parseDOM: [
        { tag: 'u' },
        { style: 'text-decoration', getAttrs: (v) => v.includes('underline') && null },
      ],
      toDOM: () => ['u', 0],
    },
  },
  keymap: () => ({ 'Mod-u': toggleUnderline(), 'Mod-U': toggleUnderline() }),
}))

/** Strikethrough. `Mod-Shift-s` or `~~text~~`. */
export const strike: () => Extension = defineExtension(() => ({
  name: 'strike',
  marks: {
    strike: {
      parseDOM: [
        { tag: 's' },
        { tag: 'del' },
        { tag: 'strike' },
        { style: 'text-decoration', getAttrs: (v) => v.includes('line-through') && null },
      ],
      toDOM: () => ['s', 0],
    },
  },
  keymap: () => ({ 'Mod-Shift-s': toggleStrike(), 'Mod-Shift-S': toggleStrike() }),
  inputRules: ({ schema }) => {
    const type = schema.marks.strike
    return type ? [markInputRule(STRIKE, type)] : []
  },
}))

/** Inline code. `Mod-e` or `` `text` ``. No other marks inside code. */
export const code: () => Extension = defineExtension(() => ({
  name: 'code',
  marks: {
    code: {
      excludes: '_',
      code: true,
      parseDOM: [{ tag: 'code' }],
      toDOM: () => ['code', 0],
    },
  },
  keymap: () => ({ 'Mod-e': toggleCode(), 'Mod-E': toggleCode() }),
  inputRules: ({ schema }) => {
    const type = schema.marks.code
    return type ? [markInputRule(CODE, type)] : []
  },
}))

/** Options for the `link` extension. */
export interface LinkOptions {
  /** Allowed URL protocols. Default: `http`, `https`, `mailto`, `tel`. */
  protocols?: readonly string[]
}

/**
 * Links. Unsafe URLs (such as `javascript:`) are dropped on paste and refused
 * by `setLink()`. Links never get `target="_blank"`: opening new windows
 * without warning is an accessibility problem.
 */
export const link: (options?: LinkOptions) => Extension = defineExtension(
  (options: LinkOptions = {}) => {
    const protocols = options.protocols ?? DEFAULT_PROTOCOLS
    const spec: MarkSpec = {
      attrs: {
        href: {
          validate: (value: unknown) => {
            if (typeof value !== 'string' || !isAllowedUrl(value, protocols)) {
              throw new RangeError('[writeon] link href must be a URL with an allowed protocol')
            }
          },
        },
        title: { default: null, validate: 'string|null' },
      },
      inclusive: false,
      protocols,
      parseDOM: [
        {
          tag: 'a[href]',
          getAttrs: (node) => {
            const el = node as HTMLElement
            const href = el.getAttribute('href') ?? ''
            return isAllowedUrl(href, protocols) ? { href, title: el.getAttribute('title') } : false
          },
        },
      ],
      toDOM: (mark) => {
        const href = String(mark.attrs.href)
        return [
          'a',
          {
            href: isAllowedUrl(href, protocols) ? href : null,
            title: mark.attrs.title,
            rel: 'noopener noreferrer nofollow',
          },
          0,
        ]
      },
    }
    return { name: 'link', marks: { link: spec } }
  },
)

// --- nodes ----------------------------------------------------------------

/** Options for the `heading` extension. */
export interface HeadingOptions {
  /** Heading levels the user can create. Default `[1, 2, 3]`. */
  levels?: readonly HeadingLevel[]
}

/** Headings. `Mod-Alt-1…6`, `# ` … `###### `; `Mod-Alt-0` back to paragraph. */
export const heading: (options?: HeadingOptions) => Extension = defineExtension(
  (options: HeadingOptions = {}) => {
    const levels = [...(options.levels ?? [1, 2, 3])].sort((a, b) => a - b)
    const first = levels[0] ?? 1
    return {
      name: 'heading',
      nodes: {
        heading: {
          attrs: {
            level: {
              default: first,
              validate: (value: unknown) => {
                if (!levels.includes(value as HeadingLevel)) {
                  throw new RangeError(
                    `[writeon] heading level must be one of ${levels.join(', ')}`,
                  )
                }
              },
            },
          },
          content: 'inline*',
          group: 'block',
          defining: true,
          levels,
          parseDOM: levels.map((level) => ({ tag: `h${level}`, attrs: { level } })),
          toDOM: (node) => [`h${node.attrs.level}`, 0],
        },
      },
      keymap: () => {
        const bindings: Record<string, Command> = { 'Mod-Alt-0': setParagraph() }
        for (const level of levels) bindings[`Mod-Alt-${level}`] = toggleHeading(level)
        return bindings
      },
      inputRules: ({ schema }) => {
        const type = schema.nodes.heading
        if (!type) return []
        return levels.map(
          (level) =>
            new InputRule(new RegExp(`^#{${level}}\\s$`), (state, _match, start, end) => {
              const $start = state.doc.resolve(start)
              if (!$start.node(-1).canReplaceWith($start.index(-1), $start.indexAfter(-1), type)) {
                return null
              }
              return state.tr.delete(start, end).setBlockType(start, start, type, { level })
            }),
        )
      },
    }
  },
)

/** Bullet and ordered lists. `Mod-Shift-8` / `Mod-Shift-7`, `- ` / `1. `, `Tab` / `Shift-Tab` to nest. */
export const list: () => Extension = defineExtension(() => ({
  name: 'list',
  nodes: {
    bulletList: {
      content: 'listItem+',
      group: 'block',
      parseDOM: [{ tag: 'ul' }],
      toDOM: () => ['ul', 0],
    },
    orderedList: {
      attrs: {
        order: {
          default: 1,
          validate: (value: unknown) => {
            if (!Number.isInteger(value) || (value as number) < 0 || (value as number) > 1e9) {
              throw new RangeError('[writeon] orderedList order must be a non-negative integer')
            }
          },
        },
      },
      content: 'listItem+',
      group: 'block',
      parseDOM: [
        {
          tag: 'ol',
          getAttrs: (node) => {
            const start = (node as HTMLElement).getAttribute('start')
            return { order: start ? Number.parseInt(start, 10) || 1 : 1 }
          },
        },
      ],
      toDOM: (node) => ['ol', node.attrs.order === 1 ? {} : { start: node.attrs.order }, 0],
    },
    listItem: {
      content: 'paragraph block*',
      defining: true,
      parseDOM: [{ tag: 'li' }],
      toDOM: () => ['li', 0],
    },
  },
  keymap: ({ schema }) => {
    const item = schema.nodes.listItem
    const bindings: Record<string, Command> = {
      // Tab only acts inside a list; elsewhere it moves focus as usual (no keyboard trap).
      Tab: sinkListItem(),
      'Shift-Tab': liftListItem(),
      'Mod-Shift-8': toggleBulletList(),
      'Mod-Shift-7': toggleOrderedList(),
    }
    if (item) bindings.Enter = splitListItem(item)
    return bindings
  },
  inputRules: ({ schema }) => {
    const rules: InputRule[] = []
    const bullet = schema.nodes.bulletList
    const ordered = schema.nodes.orderedList
    if (bullet) rules.push(wrappingInputRule(/^\s*([-+*])\s$/, bullet))
    if (ordered) {
      rules.push(
        wrappingInputRule(
          /^(\d+)\.\s$/,
          ordered,
          (match) => ({ order: Number(match[1]) }),
          (match, node) => node.childCount + node.attrs.order === Number(match[1]),
        ),
      )
    }
    return rules
  },
}))

/** Block quotes. `Mod-Shift-b` or `> `. */
export const blockquote: () => Extension = defineExtension(() => ({
  name: 'blockquote',
  nodes: {
    blockquote: {
      content: 'block+',
      group: 'block',
      defining: true,
      parseDOM: [{ tag: 'blockquote' }],
      toDOM: () => ['blockquote', 0],
    },
  },
  keymap: () => ({ 'Mod-Shift-b': toggleBlockquote(), 'Mod-Shift-B': toggleBlockquote() }),
  inputRules: ({ schema }) => {
    const type = schema.nodes.blockquote
    return type ? [wrappingInputRule(/^\s*>\s$/, type)] : []
  },
}))

/** Line break inside a block. `Shift-Enter` or `Mod-Enter`. */
export const hardBreak: () => Extension = defineExtension(() => ({
  name: 'hardBreak',
  nodes: {
    hardBreak: {
      inline: true,
      group: 'inline',
      selectable: false,
      parseDOM: [{ tag: 'br' }],
      toDOM: () => ['br'],
      // A new line in getText() and in text copied to the clipboard.
      leafText: () => '\n',
    },
  },
  keymap: () => ({ 'Shift-Enter': insertHardBreak(), 'Mod-Enter': insertHardBreak() }),
}))

/** Options for the `history` extension. */
export interface HistoryOptions {
  /** How many undo steps to keep. Default 100. */
  depth?: number
  /** Changes closer together than this (ms) merge into one undo step. Default 500. */
  newGroupDelay?: number
}

/** Undo and redo. `Mod-z`, `Mod-Shift-z` / `Mod-y`; `Backspace` right after a shortcut undoes it. */
export const history: (options?: HistoryOptions) => Extension = defineExtension(
  (options: HistoryOptions = {}) => ({
    name: 'history',
    plugins: () => [
      pmHistory({
        ...(options.depth !== undefined && { depth: options.depth }),
        ...(options.newGroupDelay !== undefined && { newGroupDelay: options.newGroupDelay }),
      }),
    ],
    keymap: () => ({
      'Mod-z': undo(),
      'Mod-Shift-z': redo(),
      'Mod-y': redo(),
      Backspace: undoInputRule,
    }),
  }),
)
