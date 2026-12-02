/**
 * Command factories for `editor.run()` and `editor.can()`: marks, block types,
 * lists, links, history.
 *
 * @packageDocumentation
 * @module @writeon/core/commands
 */

import { lift, setBlockType, toggleMark, wrapIn } from 'prosemirror-commands'
import { redo as pmRedo, undo as pmUndo } from 'prosemirror-history'
import type { Mark, MarkType, NodeSpec, Node as PMNode, ResolvedPos } from 'prosemirror-model'
import {
  liftListItem as pmLiftListItem,
  sinkListItem as pmSinkListItem,
  wrapInList,
} from 'prosemirror-schema-list'
import type { EditorState } from 'prosemirror-state'
import type { Command, HeadingLevel } from '../types'

export type { HeadingLevel } from '../types'

import { DEFAULT_PROTOCOLS, isAllowedUrl } from '../url'

// Every command looks its node or mark up by name and returns `false` when the
// extension that defines it is not added, so commands never throw.

// --- marks ----------------------------------------------------------------

const markToggle = (name: string) => (): Command => (state, dispatch, view) => {
  const type = state.schema.marks[name]
  return type ? toggleMark(type)(state, dispatch, view) : false
}

/** Toggle bold on the selection. Requires the `bold` extension. */
export const toggleBold: () => Command = markToggle('bold')
/** Toggle italic on the selection. Requires the `italic` extension. */
export const toggleItalic: () => Command = markToggle('italic')
/** Toggle underline on the selection. Requires the `underline` extension. */
export const toggleUnderline: () => Command = markToggle('underline')
/** Toggle strikethrough on the selection. Requires the `strike` extension. */
export const toggleStrike: () => Command = markToggle('strike')
/** Toggle inline code on the selection. Requires the `code` extension. */
export const toggleCode: () => Command = markToggle('code')

/** Remove every mark from the selection (or from what is typed next). */
export function clearFormatting(): Command {
  return (state, dispatch) => {
    const { from, to, empty } = state.selection
    if (empty) {
      if (!state.storedMarks?.length && !state.selection.$from.marks().length) return false
      dispatch?.(state.tr.setStoredMarks([]))
      return true
    }
    if (!hasAnyMark(state, from, to)) return false
    dispatch?.(state.tr.removeMark(from, to).setStoredMarks([]))
    return true
  }
}

function hasAnyMark(state: EditorState, from: number, to: number): boolean {
  let found = false
  state.doc.nodesBetween(from, to, (node) => {
    if (node.marks.length > 0) found = true
    return !found
  })
  return found
}

// --- blocks ---------------------------------------------------------------

/** Turn the selected blocks into paragraphs. */
export function setParagraph(): Command {
  return (state, dispatch, view) => {
    const type = state.schema.nodes.paragraph
    return type ? setBlockType(type)(state, dispatch, view) : false
  }
}

/** Turn the selected blocks into headings of `level`. Requires the `heading` extension. */
export function setHeading(level: HeadingLevel): Command {
  return (state, dispatch, view) => {
    const type = state.schema.nodes.heading
    if (!type || !allowedLevels(type.spec).includes(level)) return false
    return setBlockType(type, { level })(state, dispatch, view)
  }
}

/** Heading of `level` if the block is not one already, otherwise back to a paragraph. */
export function toggleHeading(level: HeadingLevel): Command {
  return (state, dispatch, view) => {
    const parent = state.selection.$from.parent
    if (parent.type.name === 'heading' && parent.attrs.level === level) {
      return setParagraph()(state, dispatch, view)
    }
    return setHeading(level)(state, dispatch, view)
  }
}

function allowedLevels(spec: NodeSpec): readonly number[] {
  return (spec.levels as readonly number[] | undefined) ?? [1, 2, 3, 4, 5, 6]
}

/** Wrap the selection in a blockquote, or lift it out of one. Requires `blockquote`. */
export function toggleBlockquote(): Command {
  return (state, dispatch, view) => {
    const type = state.schema.nodes.blockquote
    if (!type) return false
    if (findAncestor(state.selection.$from, (node) => node.type === type)) {
      return lift(state, dispatch)
    }
    return wrapIn(type)(state, dispatch, view)
  }
}

/** Insert a line break inside the current block. Requires `hardBreak`. */
export function insertHardBreak(): Command {
  return (state, dispatch) => {
    const type = state.schema.nodes.hardBreak
    if (!type || !state.selection.$from.parent.inlineContent) return false
    dispatch?.(state.tr.replaceSelectionWith(type.create()).scrollIntoView())
    return true
  }
}

// --- lists ----------------------------------------------------------------

const toggleList =
  (name: 'bulletList' | 'orderedList') => (): Command => (state, dispatch, view) => {
    const listType = state.schema.nodes[name]
    const itemType = state.schema.nodes.listItem
    if (!listType || !itemType) return false
    const list = findAncestor(
      state.selection.$from,
      (node) => node.type.name === 'bulletList' || node.type.name === 'orderedList',
    )
    if (list && list.node.type === listType) {
      return pmLiftListItem(itemType)(state, dispatch)
    }
    if (list) {
      // Switch between bullet and ordered without unwrapping.
      dispatch?.(state.tr.setNodeMarkup(list.pos, listType))
      return true
    }
    return wrapInList(listType)(state, dispatch, view)
  }

/** Bullet list on/off, or switch an ordered list to bullets. Requires `list`. */
export const toggleBulletList: () => Command = toggleList('bulletList')
/** Ordered list on/off, or switch a bullet list to numbers. Requires `list`. */
export const toggleOrderedList: () => Command = toggleList('orderedList')

/** Indent the list item (nest it under the previous one). Requires `list`. */
export function sinkListItem(): Command {
  return (state, dispatch) => {
    const type = state.schema.nodes.listItem
    return type ? pmSinkListItem(type)(state, dispatch) : false
  }
}

/** Outdent the list item, leaving the list at the top level. Requires `list`. */
export function liftListItem(): Command {
  return (state, dispatch) => {
    const type = state.schema.nodes.listItem
    return type ? pmLiftListItem(type)(state, dispatch) : false
  }
}

// --- links ----------------------------------------------------------------

/** Attributes for `setLink()`. */
export interface LinkAttrs {
  /** Link target. Trimmed; must use an allowed protocol. */
  href: string
  /** Optional `title` attribute. Default: none. */
  title?: string | null
}

/**
 * Link the selection to `href`. With an empty selection inside a link, the
 * whole link is updated; with an empty selection elsewhere, `href` is inserted
 * as linked text. Returns `false` for URLs with a protocol that is not allowed.
 * Requires the `link` extension.
 */
export function setLink(attrs: LinkAttrs): Command {
  return (state, dispatch) => {
    const type = state.schema.marks.link
    if (!type) return false
    const protocols = (type.spec.protocols as readonly string[] | undefined) ?? DEFAULT_PROTOCOLS
    const href = attrs.href.trim()
    if (!isAllowedUrl(href, protocols)) return false
    const mark = type.create({ href, title: attrs.title ?? null })

    const { from, to, empty, $from } = state.selection
    if (!empty) {
      dispatch?.(state.tr.removeMark(from, to, type).addMark(from, to, mark))
      return true
    }
    const range = markRange($from, type)
    if (range) {
      dispatch?.(
        state.tr.removeMark(range.from, range.to, type).addMark(range.from, range.to, mark),
      )
      return true
    }
    if (!$from.parent.inlineContent) return false
    dispatch?.(state.tr.insert(from, state.schema.text(href, [mark])))
    return true
  }
}

/** Remove the link from the selection, or the whole link the cursor is in. */
export function unsetLink(): Command {
  return (state, dispatch) => {
    const type = state.schema.marks.link
    if (!type) return false
    const { from, to, empty, $from } = state.selection
    const range = empty ? markRange($from, type) : { from, to }
    if (!range || !state.doc.rangeHasMark(range.from, range.to, type)) return false
    dispatch?.(state.tr.removeMark(range.from, range.to, type))
    return true
  }
}

/** The extent of the mark of `type` around `$pos`, merging adjacent text with an equal mark. */
function markRange($pos: ResolvedPos, type: MarkType): { from: number; to: number } | null {
  const ranges: { mark: Mark; from: number; to: number }[] = []
  let pos = $pos.start()
  $pos.parent.forEach((child) => {
    const mark = child.marks.find((m) => m.type === type)
    const last = ranges[ranges.length - 1]
    if (mark && last && last.to === pos && last.mark.eq(mark)) {
      last.to = pos + child.nodeSize
    } else if (mark) {
      ranges.push({ mark, from: pos, to: pos + child.nodeSize })
    }
    pos += child.nodeSize
  })
  const hit = ranges.find((r) => r.from <= $pos.pos && $pos.pos <= r.to)
  return hit ? { from: hit.from, to: hit.to } : null
}

// --- history --------------------------------------------------------------

/** Undo the last change. Requires the `history` extension. */
export function undo(): Command {
  return (state, dispatch) => pmUndo(state, dispatch)
}

/** Redo the last undone change. Requires the `history` extension. */
export function redo(): Command {
  return (state, dispatch) => pmRedo(state, dispatch)
}

// --- helpers --------------------------------------------------------------

function findAncestor(
  $pos: ResolvedPos,
  predicate: (node: PMNode) => boolean,
): { node: PMNode; pos: number } | null {
  for (let depth = $pos.depth; depth > 0; depth--) {
    const node = $pos.node(depth)
    if (predicate(node)) return { node, pos: $pos.before(depth) }
  }
  return null
}
