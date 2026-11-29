import { advancedSchema } from '@mfsv-rte/advanced/schema'
import { createEditor } from '@mfsv-rte/core'
import { basic } from '@mfsv-rte/core/presets'
import '@mfsv-rte/kit/style.css'
import { mountToolbar } from '@mfsv-rte/kit'

// <div class="rte-root">
//   <div id="toolbar"></div>
//   <div id="editor" class="rte-content"></div>
// </div>
const root = document.querySelector<HTMLElement>('.rte-root')
const toolbarHost = document.querySelector<HTMLElement>('#toolbar')
const element = document.querySelector<HTMLElement>('#editor')
if (!root || !toolbarHost || !element) {
  throw new Error('Missing elements')
}

const editor = createEditor({
  element,
  extensions: [...basic(), advancedSchema()],
  label: 'Notes',
})
mountToolbar(toolbarHost, editor)

// The advanced UI and its behaviour come in a separate chunk.
const { mountAdvanced } = await import('@mfsv-rte/kit/advanced')
mountAdvanced(root, editor, { slash: true })
