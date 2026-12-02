/**
 * Custom blocks ("embeds"): a block the editor shows as a placeholder and
 * your front end replaces with its own component, such as a list of pickup
 * branches. Documents store `{ type: 'embed', attrs: { kind, props } }`; the
 * kinds and their props are configured, so the server (`validate()`) drops
 * anything else. Small and eager: add `embed()` to the editor from the start.
 *
 * Experimental: the API can change in a minor release (see the stability
 * page). Stored embeds keep loading.
 *
 * @packageDocumentation
 * @module @writeon/advanced/embed
 */

import type { Command, Editor } from '@writeon/core'
import { defineExtension, type Extension } from '@writeon/core/extension'
import type { NodeType, Node as PMNode } from 'prosemirror-model'
import { type EditorState, NodeSelection, TextSelection } from 'prosemirror-state'

/**
 * A text field of an embed.
 *
 * @experimental
 */
export interface EmbedStringProp {
  /** A text field. */
  type: 'string'
  /** Shown in the form. */
  label: string
  /** Must be filled in. */
  required?: boolean
  /** Value for a new embed. */
  default?: string
  /** Longest value. Default 500. */
  maxLength?: number
}

/**
 * A number field of an embed.
 *
 * @experimental
 */
export interface EmbedNumberProp {
  /** A number field. */
  type: 'number'
  /** Shown in the form. */
  label: string
  /** Must be filled in. */
  required?: boolean
  /** Value for a new embed. */
  default?: number
  /** Smallest value. */
  min?: number
  /** Largest value. */
  max?: number
  /** Whole numbers only. */
  integer?: boolean
}

/**
 * A yes/no field of an embed.
 *
 * @experimental
 */
export interface EmbedBooleanProp {
  /** A yes/no field. */
  type: 'boolean'
  /** Shown in the form. */
  label: string
  /** Value for a new embed. Default false. */
  default?: boolean
}

/**
 * One choice of an `enum` field.
 *
 * @experimental
 */
export interface EmbedOption {
  /** Stored in the document. */
  value: string
  /** Shown in the form. */
  label: string
}

/**
 * A choice from fixed options.
 *
 * @experimental
 */
export interface EmbedEnumProp {
  /** A choice from fixed options. */
  type: 'enum'
  /** Shown in the form. */
  label: string
  /** The choices: the stored value and its label. */
  options: readonly EmbedOption[]
  /** Must be chosen. */
  required?: boolean
  /** Value for a new embed. */
  default?: string
}

/**
 * One field of an embed's settings.
 *
 * @experimental
 */
export type EmbedPropSpec = EmbedStringProp | EmbedNumberProp | EmbedBooleanProp | EmbedEnumProp

/**
 * A stored prop value.
 *
 * @experimental
 */
export type EmbedPropValue = string | number | boolean

/**
 * An embed's settings, by field name.
 *
 * @experimental
 */
export type EmbedProps = Readonly<Record<string, EmbedPropValue>>

/**
 * A kind of block the user can insert.
 *
 * @experimental
 */
export interface EmbedKind {
  /** Stored in the document, e.g. `'pickup-branches'`. Letters, digits, `-` and `_`. */
  id: string
  /** Shown in the menu and in the editor, e.g. `'Olib ketish filiallari'`. */
  label: string
  /** A second line in the menu. */
  description?: string
  /** Settings the user fills in, by field name (letters, digits, `_`). */
  props?: Readonly<Record<string, EmbedPropSpec>>
}

/**
 * Options for `embed()`.
 *
 * @experimental
 */
export interface EmbedOptions {
  /** The blocks the user can insert. */
  kinds: readonly EmbedKind[]
}

const ID = /^[a-z0-9_-]{1,64}$/i
const KEY = /^[a-z_][a-z0-9_]{0,63}$/i

/** Any props value the schema accepts: a flat object of short plain values. */
function isFlatProps(value: unknown): boolean {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const entries = Object.entries(value)
  return (
    entries.length <= 64 &&
    entries.every(
      ([key, item]) =>
        KEY.test(key) &&
        (typeof item === 'boolean' ||
          (typeof item === 'number' && Number.isFinite(item)) ||
          (typeof item === 'string' && item.length <= 2000)),
    )
  )
}

/**
 * Why `props` are not valid for `kind`, or null when they are. Missing
 * optional fields are fine; unknown fields, wrong types and values out of
 * range are not.
 *
 * @experimental
 */
export function embedPropsError(kind: EmbedKind, props: unknown): string | null {
  const specs = kind.props ?? {}
  if (props === null || props === undefined) props = {}
  if (typeof props !== 'object' || Array.isArray(props)) return 'props must be an object'
  const values = props as Record<string, unknown>
  for (const key of Object.keys(values)) {
    if (!(key in specs)) return `unknown field "${key}"`
  }
  for (const [key, spec] of Object.entries(specs)) {
    const value = values[key]
    if (value === undefined || value === '') {
      if ('required' in spec && spec.required) return `"${key}" is required`
      continue
    }
    switch (spec.type) {
      case 'string':
        if (typeof value !== 'string') return `"${key}" must be text`
        if (value.length > (spec.maxLength ?? 500)) return `"${key}" is too long`
        break
      case 'number':
        if (typeof value !== 'number' || !Number.isFinite(value)) return `"${key}" must be a number`
        if (spec.integer && !Number.isInteger(value)) return `"${key}" must be a whole number`
        if (spec.min !== undefined && value < spec.min) return `"${key}" is below ${spec.min}`
        if (spec.max !== undefined && value > spec.max) return `"${key}" is above ${spec.max}`
        break
      case 'boolean':
        if (typeof value !== 'boolean') return `"${key}" must be true or false`
        break
      case 'enum':
        if (!spec.options.some((option) => option.value === value))
          return `"${key}" is not one of the options`
        break
    }
  }
  return null
}

/**
 * The props of a new embed: the defaults, overridden by `props`, empty values dropped.
 *
 * @experimental
 */
export function embedDefaults(kind: EmbedKind, props: EmbedProps = {}): EmbedProps {
  const out: Record<string, EmbedPropValue> = {}
  for (const [key, spec] of Object.entries(kind.props ?? {})) {
    const value = key in props ? props[key] : spec.default
    if (value !== undefined && value !== '') out[key] = value
  }
  return out
}

/**
 * Custom blocks your front end renders. Each kind is a block the user
 * inserts from a menu (and edits through a form when it has props); the
 * editor shows it as `[[Label]]`. HTML: `<div data-embed="kind"
 * data-props="{…}">[[Label]]</div>`; Markdown: `[[kind {"key":"value"}]]`.
 *
 * @example
 * ```ts
 * embed({
 *   kinds: [
 *     { id: 'pickup-branches', label: 'Olib ketish filiallari' },
 *     {
 *       id: 'product-list',
 *       label: 'Mahsulotlar',
 *       props: {
 *         category: { type: 'string', label: 'Kategoriya', required: true },
 *         limit: { type: 'number', label: 'Soni', integer: true, min: 1, max: 24, default: 8 },
 *       },
 *     },
 *   ],
 * })
 * ```
 *
 * @experimental
 */
export const embed: (options: EmbedOptions) => Extension = /* @__PURE__ */ defineExtension(
  (options: EmbedOptions) => {
    for (const kind of options.kinds) {
      if (!ID.test(kind.id)) {
        throw new TypeError(
          `[writeon] embed(): kind "${kind.id}" needs an id of letters, digits, - or _.`,
        )
      }
      for (const key of Object.keys(kind.props ?? {})) {
        if (!KEY.test(key)) {
          throw new TypeError(
            `[writeon] embed(): field "${key}" of "${kind.id}" needs a name of letters, digits or _.`,
          )
        }
      }
    }
    const byId = new Map(options.kinds.map((kind) => [kind.id, kind]))
    const read = (element: HTMLElement): { kind: string; props: EmbedProps } | false => {
      const id = element.getAttribute('data-embed')
      const kind = id ? byId.get(id) : undefined
      if (!kind) return false
      let props: unknown = {}
      try {
        props = JSON.parse(element.getAttribute('data-props') || '{}')
      } catch {
        return false
      }
      return embedPropsError(kind, props) ? false : { kind: kind.id, props: props as EmbedProps }
    }
    return {
      name: 'embed',
      nodes: {
        embed: {
          group: 'block',
          atom: true,
          selectable: true,
          draggable: true,
          // Read by the commands and the UI: the configured kinds.
          kinds: options.kinds,
          attrs: {
            kind: {
              validate: (value: unknown) => {
                if (typeof value !== 'string' || !byId.has(value)) {
                  throw new RangeError(`[writeon] Unknown embed kind: ${JSON.stringify(value)}`)
                }
              },
            },
            props: {
              default: {},
              validate: (value: unknown) => {
                if (!isFlatProps(value)) {
                  throw new RangeError(
                    '[writeon] Embed props must be an object of text, numbers and true/false.',
                  )
                }
              },
            },
          },
          // Read by validate() from @writeon/server: props must fit their kind.
          validateAttrs: (attrs: { kind: string; props: unknown }) => {
            const kind = byId.get(attrs.kind)
            const error = kind ? embedPropsError(kind, attrs.props) : 'unknown kind'
            return error ? `Embed "${attrs.kind}": ${error}.` : null
          },
          parseDOM: [{ tag: 'div[data-embed]', getAttrs: read }],
          toDOM: (node: PMNode) => {
            const kind = byId.get(node.attrs.kind as string)
            const props = node.attrs.props as EmbedProps
            const hasProps = Object.keys(props ?? {}).length > 0
            return [
              'div',
              {
                class: 'writeon-embed',
                'data-embed': node.attrs.kind,
                ...(hasProps ? { 'data-props': JSON.stringify(props) } : {}),
              },
              `[[${kind?.label ?? node.attrs.kind}]]`,
            ]
          },
        },
      },
    }
  },
)

/**
 * The kinds configured with `embed()` in this editor's schema, or none.
 *
 * @experimental
 */
export function embedKinds(editor: Editor): readonly EmbedKind[] {
  return kindsOf(editor.pm.state)
}

function kindsOf(state: EditorState): readonly EmbedKind[] {
  return (state.schema.nodes.embed?.spec.kinds as readonly EmbedKind[] | undefined) ?? []
}

/**
 * The selected embed, from `selectedEmbed()`.
 *
 * @experimental
 */
export interface SelectedEmbed {
  /** Its kind, as configured. */
  kind: EmbedKind
  /** Its settings. */
  props: EmbedProps
  /** Its position in the document. */
  pos: number
}

/**
 * The selected embed (its kind, props and position), or null.
 *
 * @experimental
 */
export function selectedEmbed(editor: Editor): SelectedEmbed | null {
  return selectedIn(editor.pm.state)
}

function selectedIn(state: EditorState): SelectedEmbed | null {
  const { selection } = state
  if (!(selection instanceof NodeSelection) || selection.node.type.name !== 'embed') return null
  const kind = kindsOf(state).find((k) => k.id === selection.node.attrs.kind)
  return kind
    ? { kind, props: selection.node.attrs.props as EmbedProps, pos: selection.from }
    : null
}

function check(type: NodeType | undefined, kindId: string, props: EmbedProps, state: EditorState) {
  if (!type) return null
  const kind = kindsOf(state).find((k) => k.id === kindId)
  if (!kind) return null
  // A field the kind does not have is a mistake, not something to drop quietly.
  if (Object.keys(props).some((key) => !(key in (kind.props ?? {})))) return null
  const full = embedDefaults(kind, props)
  return embedPropsError(kind, full) ? null : { kind, props: full }
}

/**
 * Insert an embed of `kind` with the defaults and `props`: in place of an
 * empty paragraph, after the paragraph holding the cursor (text is never
 * split) or after a selected node. The cursor ends in the paragraph below.
 * Fails (returns false) for an unknown kind, an unknown field or a value
 * that is not valid, e.g. a required field left out: ask for them first.
 *
 * @experimental
 */
export function insertEmbed(kind: string, props: EmbedProps = {}): Command {
  return (state, dispatch) => {
    const type = state.schema.nodes.embed
    const valid = check(type, kind, props, state)
    if (!type || !valid) return false
    const node = type.create({ kind, props: valid.props })
    const { selection } = state

    // Where the block goes: after a selected node; in place of an empty
    // paragraph; otherwise after the paragraph the cursor is in (text is
    // never split).
    let from: number
    let to: number
    if (selection instanceof NodeSelection) {
      from = to = selection.to
    } else {
      const { $from } = selection
      if (!$from.parent.isTextblock || $from.depth < 1) return false
      const empty = $from.parent.content.size === 0 && selection.empty
      from = empty ? $from.before() : $from.after()
      to = empty ? $from.after() : from
    }
    const $at = state.doc.resolve(from)
    const index = $at.index()
    if (!$at.parent.canReplaceWith(index, to > from ? index + 1 : index, type)) return false

    if (dispatch) {
      const tr = state.tr.replaceWith(from, to, node)
      // Leave the cursor after the block, in a paragraph (made if needed), so
      // typing goes on below it instead of replacing it.
      const end = from + node.nodeSize
      if (!tr.doc.resolve(end).nodeAfter?.isTextblock && state.schema.nodes.paragraph) {
        tr.insert(end, state.schema.nodes.paragraph.create())
      }
      tr.setSelection(TextSelection.create(tr.doc, end + 1))
      dispatch(tr.scrollIntoView())
    }
    return true
  }
}

/**
 * Replace the props of the selected embed. Fails when they are not valid.
 *
 * @experimental
 */
export function updateEmbed(props: EmbedProps): Command {
  return (state, dispatch) => {
    const selected = selectedIn(state)
    const type = state.schema.nodes.embed
    if (!selected || !type) return false
    const valid = check(type, selected.kind.id, props, state)
    if (!valid) return false
    if (dispatch) {
      const tr = state.tr.setNodeAttribute(selected.pos, 'props', valid.props)
      tr.setSelection(NodeSelection.create(tr.doc, selected.pos))
      dispatch(tr)
    }
    return true
  }
}
