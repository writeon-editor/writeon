import { advancedSchema } from '@writeon/advanced/schema'
import { createEditor } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import '@writeon/kit/style.css'
import { mountToolbar } from '@writeon/kit'

// <div class="writeon-root">
//   <div id="toolbar"></div>
//   <div id="editor" class="writeon-content"></div>
// </div>
const root = document.querySelector<HTMLElement>('.writeon-root')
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
const { mountAdvanced } = await import('@writeon/kit/advanced')
mountAdvanced(root, editor, { slash: true })
