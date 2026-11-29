import { createEditor } from '@mfsv-rte/core'
import { toggleBold } from '@mfsv-rte/core/commands'
import { basic } from '@mfsv-rte/core/presets'

// <div id="editor"></div> and <button id="bold">Bold</button>
const element = document.querySelector<HTMLElement>('#editor')
if (!element) throw new Error('No #editor element')

const editor = createEditor({
  element,
  extensions: basic(),
  // Required: screen readers announce the editor by this name.
  label: 'Article text',
  placeholder: 'Start writing…',
  onChange: (editor) => console.log(editor.getJSON()),
})

// Commands are factories: call toggleBold(), then run the result.
document.querySelector('#bold')?.addEventListener('click', () => {
  editor.run(toggleBold())
})
