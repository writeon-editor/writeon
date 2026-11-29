import { type Command, createEditor } from '@mfsv-rte/core'
import {
  defineExtension,
  markInputRule,
} from '@mfsv-rte/core/extension'
import { basic } from '@mfsv-rte/core/presets'
import { toggleMark } from 'prosemirror-commands'

// Toggles the highlight mark.
// A factory, like every built-in command.
export function toggleHighlight(): Command {
  return (state, dispatch) => {
    const type = state.schema.marks.highlight
    return type ? toggleMark(type)(state, dispatch) : false
  }
}

// Typing ==text== highlights the text.
const doubleEquals = /(?:^|[^=])(==([^=\s](?:[^=]*[^=\s])?)==)$/

// Highlighted text: <mark> in HTML, Mod-Shift-h or ==text==.
export const highlight = defineExtension(() => ({
  name: 'highlight',

  marks: {
    highlight: {
      parseDOM: [{ tag: 'mark' }],
      toDOM: () => ['mark', 0],
    },
  },

  keymap: () => ({ 'Mod-Shift-h': toggleHighlight() }),

  inputRules: ({ schema }) => {
    const type = schema.marks.highlight
    return type ? [markInputRule(doubleEquals, type)] : []
  },
}))

const editor = createEditor({
  extensions: [...basic(), highlight()],
  label: 'Notes',
})
editor.run(toggleHighlight())
