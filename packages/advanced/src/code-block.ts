import type { Command } from '@mfsv-rte/core'
import { defineExtension, type Extension } from '@mfsv-rte/core/extension'
import { exitCode, newlineInCode, setBlockType } from 'prosemirror-commands'
import { textblockTypeInputRule } from 'prosemirror-inputrules'
import { TextSelection } from 'prosemirror-state'

/**
 * Code block on/off; `language` sets its language (e.g. "ts") when turning
 * it on. Requires `advancedSchema()`.
 */
export function toggleCodeBlock(language: string | null = null): Command {
  return (state, dispatch) => {
    const { codeBlock, paragraph } = state.schema.nodes
    if (!codeBlock || !paragraph) return false
    if (state.selection.$from.parent.type === codeBlock)
      return setBlockType(paragraph)(state, dispatch)
    return setBlockType(codeBlock, { language })(state, dispatch)
  }
}

/** Change the language of the code block at the selection. Requires `advancedSchema()`. */
export function setCodeBlockLanguage(language: string | null): Command {
  return (state, dispatch) => {
    const { $from } = state.selection
    if ($from.parent.type.name !== 'codeBlock') return false
    const pos = $from.before()
    try {
      const tr = state.tr.setNodeMarkup(pos, undefined, { ...$from.parent.attrs, language })
      dispatch?.(tr)
      return true
    } catch {
      return false // the schema rejected the language
    }
  }
}

// Enter on the second empty line at the end leaves the block (like most editors).
const exitOnTripleEnter: Command = (state, dispatch) => {
  const { $from, empty } = state.selection
  if (!empty || $from.parent.type.name !== 'codeBlock') return false
  if ($from.parentOffset !== $from.parent.content.size) return false
  if (!$from.parent.textContent.endsWith('\n\n')) return false
  const type = $from.node(-1).contentMatchAt($from.indexAfter(-1)).defaultType
  const paragraph = type?.isTextblock ? type.createAndFill() : null
  if (!paragraph) return false
  if (dispatch) {
    const tr = state.tr.delete($from.pos - 2, $from.pos)
    const at = tr.mapping.map($from.after())
    tr.insert(at, paragraph)
    tr.setSelection(TextSelection.create(tr.doc, at + 1))
    dispatch(tr.scrollIntoView())
  }
  return true
}

// Backspace at the start of an empty code block turns it back into a paragraph.
const resetEmpty: Command = (state, dispatch) => {
  const { $from, empty } = state.selection
  if (!empty || $from.parent.type.name !== 'codeBlock' || $from.parent.content.size > 0)
    return false
  const paragraph = state.schema.nodes.paragraph
  return paragraph ? setBlockType(paragraph)(state, dispatch) : false
}

/**
 * Code block behaviour: ```` ``` ```` (optionally with a language, ```` ```ts ````)
 * plus space starts one, `Mod-Alt-c` toggles, Enter adds a line, Enter on the
 * second empty line at the end or `Mod-Enter` leaves it. Tab is not captured,
 * so keyboard users can always move focus out of the editor.
 */
export const codeBlock: () => Extension = /* @__PURE__ */ defineExtension(() => ({
  name: 'codeBlock',
  requires: ['advancedSchema'],
  // Before basic's keymaps: Mod-Enter here means "check" / "leave the block", not a line break.
  priority: 110,
  keymap: () => ({
    'Mod-Alt-c': toggleCodeBlock(),
    Enter: exitOnTripleEnter,
    'Mod-Enter': exitCode,
    // A line break in code is a newline character, not a hard break node.
    'Shift-Enter': newlineInCode,
    Backspace: resetEmpty,
  }),
  inputRules: ({ schema }) =>
    schema.nodes.codeBlock
      ? [
          textblockTypeInputRule(
            /^```([a-zA-Z0-9+#._-]{0,32})\s$/,
            schema.nodes.codeBlock,
            (match) => ({
              language: match[1] || null,
            }),
          ),
        ]
      : [],
}))
