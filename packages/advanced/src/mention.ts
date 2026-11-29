import type { Command } from '@mfsv-rte/core'

/** Attributes of a mention node. */
export interface MentionAttrs {
  /** Your stable identifier (user id, handle). Stored in the document. */
  id: string
  /** What is shown after `@`. */
  label: string
}

/**
 * Insert a mention at the selection, followed by a space so typing can go
 * on. Use it as a suggestion item's command. Requires `advancedSchema()`.
 */
export function insertMention(attrs: MentionAttrs): Command {
  return (state, dispatch) => {
    const type = state.schema.nodes.mention
    if (!type) return false
    let node: ReturnType<typeof type.create>
    try {
      node = type.create(attrs)
      node.check()
    } catch {
      return false
    }
    dispatch?.(state.tr.replaceSelectionWith(node, false).insertText(' ').scrollIntoView())
    return true
  }
}
