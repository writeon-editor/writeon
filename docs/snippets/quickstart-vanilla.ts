import { createEditor } from '@mfsv-rte/core'
import { toggleBold } from '@mfsv-rte/core/commands'
import { basic } from '@mfsv-rte/core/presets'

const element = document.querySelector<HTMLElement>('#editor')
if (!element) throw new Error('No #editor element')

const editor = createEditor({
  element,
  extensions: basic(),
  label: 'Article text', // required: the accessible name of the editable area
  placeholder: 'Start writing…',
  onChange: (editor) => console.log(editor.getJSON()),
})

document.querySelector('#bold')?.addEventListener('click', () => {
  editor.run(toggleBold())
})
