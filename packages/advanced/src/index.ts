import type { Extension } from '@mfsv-rte/core'
import { codeBlock } from './code-block'
import { taskList } from './task-list'

export { codeBlock, setCodeBlockLanguage, toggleCodeBlock } from './code-block'
export { advancedSchema } from './schema'
export { taskList, toggleTaskChecked, toggleTaskList } from './task-list'

/**
 * All advanced behaviour. Pair it with `advancedSchema()` in `createEditor()`.
 *
 * @example
 * ```ts
 * // eager
 * createEditor({ extensions: [...basic(), advancedSchema(), ...advanced()], label })
 * // or on demand, keeping the document, undo history and selection
 * createEditor({ extensions: [...basic(), advancedSchema()], label })
 * await editor.enable(() => import('@mfsv-rte/advanced'))
 * ```
 */
export function advanced(): Extension[] {
  return [taskList(), codeBlock()]
}

/** The default export, so `editor.enable(() => import('@mfsv-rte/advanced'))` works. */
const extensions: Extension[] = /* @__PURE__ */ advanced()
export default extensions
