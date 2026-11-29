import { advancedSchema } from '@writeon/advanced/schema'
import { createEditor } from '@writeon/core'
import { basic } from '@writeon/core/presets'

// The node types are small and loaded up front, so every document
// opens and renders before the advanced behaviour arrives.
export const extensions = [...basic(), advancedSchema()]

const editor = createEditor({ extensions, label: 'Notes' })

// Later, when the user needs it. Shortcuts, input rules, table editing
// and the rest come in a separate chunk.
// The document, undo history and selection are kept.
export async function turnOnAdvanced(): Promise<void> {
  await editor.enable(() => import('@writeon/advanced'))
}
