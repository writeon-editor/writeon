import { advancedSchema } from '@mfsv-rte/advanced/schema'
import { createEditor } from '@mfsv-rte/core'
import { basic } from '@mfsv-rte/core/presets'

// The schema (node types) is small and loaded up front, so every document
// opens and renders, even before advanced behaviour is loaded.
export const extensions = [...basic(), advancedSchema()]

const editor = createEditor({ extensions, label: 'Notes' })

// Later, when the user needs it: keyboard shortcuts, input rules, table
// editing and so on arrive in a separate chunk. Document, undo history and
// selection are kept.
export async function turnOnAdvanced(): Promise<void> {
  await editor.enable(() => import('@mfsv-rte/advanced'))
}
