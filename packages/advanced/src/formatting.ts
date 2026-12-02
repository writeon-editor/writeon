/**
 * Font family, text colour and text alignment. Each is configured with the
 * values your design allows; documents store only their ids, so the server
 * (`validate()`) drops anything else and `toHTML()` writes only safe CSS.
 * Small and eager: add them to the editor from the start, like
 * `advancedSchema()`.
 *
 * @packageDocumentation
 * @module @writeon/advanced/formatting
 */

import type { Command, Editor } from '@writeon/core'
import { defineExtension, type Extension } from '@writeon/core/extension'
import type { Attrs, MarkType, Node as PMNode } from 'prosemirror-model'
import type { EditorState } from 'prosemirror-state'

// --- font family ------------------------------------------------------------

/** A font the user can choose. */
export interface FontOption {
  /** Stored in the document, e.g. `'inter'`. Letters, digits, `-` and `_`. */
  id: string
  /** Shown in the menu, e.g. `'Inter'`. */
  label: string
  /** The CSS `font-family` value, e.g. `'Inter, sans-serif'`. Letters, spaces, commas, quotes and `-`. */
  css: string
}

/** Options for `fontFamily()`. */
export interface FontFamilyOptions {
  /** The fonts the user can choose. Text without a font uses the editor's own. */
  fonts: readonly FontOption[]
}

const ID = /^[a-z0-9_-]{1,64}$/i
const FONT_CSS = /^[\w\s,'"-]{1,200}$/

/** The first family in a CSS `font-family` list, without quotes, lower-cased. */
const firstFamily = (css: string): string =>
  (css.split(',')[0] ?? '')
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .toLowerCase()

/**
 * Font family as a mark, so one paragraph can mix fonts. Stores
 * `{ font: id }`; renders `<span data-font="id" style="font-family: …">`.
 * Pasted text keeps a font when its `font-family` starts with one of yours.
 *
 * @example
 * ```ts
 * fontFamily({
 *   fonts: [
 *     { id: 'inter', label: 'Inter', css: 'Inter, sans-serif' },
 *     { id: 'serif', label: 'Serif', css: 'Georgia, serif' },
 *   ],
 * })
 * ```
 */
export const fontFamily: (options: FontFamilyOptions) => Extension =
  /* @__PURE__ */ defineExtension((options: FontFamilyOptions) => {
    for (const font of options.fonts) {
      if (!ID.test(font.id) || !FONT_CSS.test(font.css)) {
        throw new TypeError(
          `[writeon] fontFamily(): font "${font.id}" needs an id of letters, digits, - or _ and a plain CSS font-family list.`,
        )
      }
    }
    const byId = new Map(options.fonts.map((font) => [font.id, font]))
    const byFamily = new Map(options.fonts.map((font) => [firstFamily(font.css), font.id]))
    return {
      name: 'fontFamily',
      marks: {
        fontFamily: {
          // Read by fontFamilies() for menus.
          fonts: options.fonts,
          attrs: {
            font: {
              validate: (value: unknown) => {
                if (typeof value !== 'string' || !byId.has(value)) {
                  throw new RangeError(`[writeon] Unknown font: ${JSON.stringify(value)}`)
                }
              },
            },
          },
          parseDOM: [
            {
              tag: 'span[data-font]',
              getAttrs: (element: HTMLElement) => {
                const id = element.getAttribute('data-font')
                return id && byId.has(id) ? { font: id } : false
              },
            },
            {
              style: 'font-family',
              getAttrs: (value: string) => {
                const id = byFamily.get(firstFamily(value))
                return id ? { font: id } : false
              },
            },
          ],
          toDOM: (mark) => {
            const font = byId.get(mark.attrs.font as string)
            return ['span', { 'data-font': mark.attrs.font, style: `font-family: ${font?.css}` }, 0]
          },
        },
      },
    }
  })

/** Set the font of the selection (or of what is typed next); `null` removes it. */
export function setFontFamily(id: string | null): Command {
  return setMark('fontFamily', id === null ? null : { font: id })
}

/** The font at the selection: its id, or null for none or a mix. */
export function activeFontFamily(editor: Editor): string | null {
  return activeMarkAttr(editor.pm.state, 'fontFamily', 'font')
}

/**
 * The fonts of `fontFamily()` in this editor, in menu order; empty without
 * it. For your own font menu.
 *
 * @example
 * ```ts
 * fontFamilies(editor).map((font) => ({ id: font.id, label: font.label, command: () => setFontFamily(font.id) }))
 * ```
 */
export function fontFamilies(editor: Editor): readonly FontOption[] {
  const spec = editor.pm.state.schema.marks.fontFamily?.spec as
    | { fonts?: readonly FontOption[] }
    | undefined
  return spec?.fonts ?? []
}

// --- text colour ------------------------------------------------------------

/** A colour the user can choose. */
export interface ColorOption {
  /** Stored in the document, e.g. `'brand'`. Letters, digits, `-` and `_`. */
  id: string
  /** Shown in the menu and announced, e.g. `'Red'`. */
  label: string
  /** CSS colour: `#rgb`, `#rrggbb` (or with alpha), or `var(--name)`. */
  value: string
}

/** Options for `textColor()`. */
export interface TextColorOptions {
  /** The colours the user can choose. Text without a colour uses the editor's own. */
  colors: readonly ColorOption[]
  /**
   * Background the text is read on, for the contrast check (hex). Default
   * `'#ffffff'`. A colour under 4.5:1 (WCAG AA) logs a warning while you
   * develop. `var()` colours are not checked.
   */
  background?: string
}

const COLOR = /^(#[0-9a-f]{3,8}|var\(--[\w-]{1,64}\))$/i

/**
 * Text colour as a mark, from your palette. Stores `{ color: id }`; renders
 * `<span data-color="id" style="color: …">`.
 *
 * @example
 * ```ts
 * textColor({
 *   colors: [
 *     { id: 'brand', label: 'Red', value: '#C00414' },
 *     { id: 'muted', label: 'Gray', value: '#475467' },
 *   ],
 * })
 * ```
 */
export const textColor: (options: TextColorOptions) => Extension = /* @__PURE__ */ defineExtension(
  (options: TextColorOptions) => {
    const background = options.background ?? '#ffffff'
    for (const color of options.colors) {
      if (!ID.test(color.id) || !COLOR.test(color.value)) {
        throw new TypeError(
          `[writeon] textColor(): colour "${color.id}" needs an id of letters, digits, - or _ and a #hex or var(--name) value.`,
        )
      }
      const ratio = contrast(color.value, background)
      if (ratio !== null && ratio < 4.5) {
        console.warn(
          `[writeon] textColor(): "${color.id}" (${color.value}) has a contrast of ${ratio.toFixed(2)}:1 on ${background}; WCAG AA needs 4.5:1 for text.`,
        )
      }
    }
    const byId = new Map(options.colors.map((color) => [color.id, color]))
    const byValue = new Map(options.colors.map((color) => [color.value.toLowerCase(), color.id]))
    return {
      name: 'textColor',
      marks: {
        textColor: {
          // Read by textColors() for menus.
          colors: options.colors,
          attrs: {
            color: {
              validate: (value: unknown) => {
                if (typeof value !== 'string' || !byId.has(value)) {
                  throw new RangeError(`[writeon] Unknown colour: ${JSON.stringify(value)}`)
                }
              },
            },
          },
          parseDOM: [
            {
              tag: 'span[data-color]',
              getAttrs: (element: HTMLElement) => {
                const id = element.getAttribute('data-color')
                return id && byId.has(id) ? { color: id } : false
              },
            },
            {
              style: 'color',
              getAttrs: (value: string) => {
                const id = byValue.get(toHex(value) ?? value.trim().toLowerCase())
                return id ? { color: id } : false
              },
            },
          ],
          toDOM: (mark) => {
            const color = byId.get(mark.attrs.color as string)
            return ['span', { 'data-color': mark.attrs.color, style: `color: ${color?.value}` }, 0]
          },
        },
      },
    }
  },
)

/** Set the colour of the selection (or of what is typed next); `null` removes it. */
export function setTextColor(id: string | null): Command {
  return setMark('textColor', id === null ? null : { color: id })
}

/** The colour at the selection: its id, or null for none or a mix. */
export function activeTextColor(editor: Editor): string | null {
  return activeMarkAttr(editor.pm.state, 'textColor', 'color')
}

/**
 * The colours of `textColor()` in this editor, in menu order; empty without
 * it. For your own colour menu (`value` is the CSS colour for a swatch).
 */
export function textColors(editor: Editor): readonly ColorOption[] {
  const spec = editor.pm.state.schema.marks.textColor?.spec as
    | { colors?: readonly ColorOption[] }
    | undefined
  return spec?.colors ?? []
}

// --- text alignment ---------------------------------------------------------

/** A text alignment. Left is the default and is stored as `null`. */
export type TextAlignment = 'left' | 'center' | 'right' | 'justify'

/** Options for `textAlign()`. */
export interface TextAlignOptions {
  /** Node types that can be aligned. Default: `['paragraph', 'heading']`. */
  types?: readonly string[]
}

const ALIGNMENTS: readonly string[] = ['center', 'right', 'justify']

/**
 * Text alignment on paragraphs and headings: an `align` attribute (`null` =
 * left, `'center'`, `'right'`, `'justify'`), rendered as `style="text-align: …"`.
 * Shortcuts: Mod-Shift-l, Mod-Shift-e, Mod-Shift-r, Mod-Shift-j.
 *
 * @example
 * ```ts
 * createEditor({ extensions: [...basic(), textAlign()], label: 'Text' })
 * ```
 */
export const textAlign: (options?: TextAlignOptions) => Extension = /* @__PURE__ */ defineExtension(
  (options: TextAlignOptions = {}) => ({
    name: 'textAlign',
    // Before basic(): ProseMirror falls back from Mod-Shift-e to Mod-e (inline code).
    priority: 110,
    attributes: [
      {
        types: options.types ?? ['paragraph', 'heading'],
        name: 'align',
        default: null,
        validate: (value) => typeof value === 'string' && ALIGNMENTS.includes(value),
        parse: (element) => {
          const value = element.style.textAlign || element.getAttribute('align') || ''
          return ALIGNMENTS.includes(value) ? value : undefined
        },
        render: (value) => (value ? { style: `text-align: ${value}` } : null),
      },
    ],
    keymap: () => ({
      'Mod-Shift-l': setTextAlign('left'),
      'Mod-Shift-e': setTextAlign('center'),
      'Mod-Shift-r': setTextAlign('right'),
      'Mod-Shift-j': setTextAlign('justify'),
    }),
  }),
)

/** Align the selected paragraphs and headings. */
export function setTextAlign(alignment: TextAlignment): Command {
  const value = alignment === 'left' ? null : alignment
  return (state, dispatch) => {
    const blocks = alignable(state)
    if (blocks.length === 0) return false
    if (dispatch) {
      const tr = state.tr
      for (const { pos } of blocks) tr.setNodeAttribute(pos, 'align', value)
      dispatch(tr)
    }
    return true
  }
}

/**
 * The alignment of the block that holds the selection (`'left'` when unset),
 * or null when that block cannot be aligned.
 */
export function activeTextAlign(editor: Editor): TextAlignment | null {
  const block = editor.pm.state.selection.$from.parent
  if (!block.type.spec.attrs?.align) return null
  return (block.attrs.align as TextAlignment | null) ?? 'left'
}

/** Whether `textAlign()` is in this editor, so an alignment menu makes sense. */
export function canAlignText(editor: Editor): boolean {
  return Object.values(editor.pm.state.schema.nodes).some(
    (type) => type.spec.attrs?.align !== undefined,
  )
}

function alignable(state: EditorState): { node: PMNode; pos: number }[] {
  const found: { node: PMNode; pos: number }[] = []
  const { from, to } = state.selection
  state.doc.nodesBetween(from, to, (node, pos) => {
    if (node.isTextblock && (node.type.spec.attrs ?? {}).align) found.push({ node, pos })
    return !node.isTextblock
  })
  return found
}

// --- shared -----------------------------------------------------------------

/** The attribute of a mark shared by the whole selection (or the cursor's marks). */
function activeMarkAttr(state: EditorState, name: string, attr: string): string | null {
  const type = state.schema.marks[name]
  if (!type) return null
  const { from, to, empty, $from } = state.selection
  if (empty) {
    const mark = type.isInSet(state.storedMarks ?? $from.marks())
    return (mark?.attrs[attr] as string | undefined) ?? null
  }
  let value: string | null | undefined
  state.doc.nodesBetween(from, to, (node) => {
    if (!node.isText || value === null) return value !== null
    const own = (type.isInSet(node.marks)?.attrs[attr] as string | undefined) ?? null
    value = value === undefined || value === own ? own : null
    return false
  })
  return value ?? null
}

/** Replace a mark of `name` on the selection; `attrs: null` removes it. */
function setMark(name: string, attrs: Attrs | null): Command {
  return (state, dispatch) => {
    const type: MarkType | undefined = state.schema.marks[name]
    if (!type) return false
    let mark: ReturnType<MarkType['create']> | null = null
    if (attrs) {
      try {
        mark = type.create(attrs)
        // The attribute validators (unknown font or colour ids throw).
        for (const [key, spec] of Object.entries(type.spec.attrs ?? {})) {
          const validate = (spec as { validate?: unknown }).validate
          if (typeof validate === 'function') validate(mark.attrs[key])
        }
      } catch {
        return false
      }
    }
    const { from, to, empty, $from } = state.selection
    if (empty) {
      if (!$from.parent.inlineContent) return false
      if (dispatch) {
        const marks = type.removeFromSet(state.storedMarks ?? $from.marks())
        dispatch(state.tr.setStoredMarks(mark ? mark.addToSet(marks) : marks))
      }
      return true
    }
    if (dispatch) {
      const tr = state.tr.removeMark(from, to, type)
      if (mark) tr.addMark(from, to, mark)
      dispatch(tr)
    }
    return true
  }
}

function toHex(value: string): string | null {
  const rgb = value.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i)
  if (rgb) {
    return `#${rgb
      .slice(1, 4)
      .map((part) => Number(part).toString(16).padStart(2, '0'))
      .join('')}`
  }
  return /^#[0-9a-f]{3,8}$/i.test(value.trim()) ? value.trim().toLowerCase() : null
}

/** WCAG contrast ratio of two hex colours, or null when one is not a hex colour. */
function contrast(foreground: string, background: string): number | null {
  const luminance = (hex: string): number | null => {
    const match = hex.match(/^#([0-9a-f]{3}|[0-9a-f]{6})(?:[0-9a-f]{2})?$/i)
    if (!match?.[1]) return null
    const digits = match[1].length === 3 ? [...match[1]].map((d) => d + d).join('') : match[1]
    const [r, g, b] = [0, 2, 4].map((i) => {
      const channel = Number.parseInt(digits.slice(i, i + 2), 16) / 255
      return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    }) as [number, number, number]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const a = luminance(foreground)
  const b = luminance(background)
  if (a === null || b === null) return null
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}
