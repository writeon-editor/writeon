import { createEditor } from '@writeon/core'
import { toggleBold } from '@writeon/core/commands'
import { basic } from '@writeon/core/presets'
// Text styles from the default kit's CSS; the core has none (see Styles).
import '@writeon/kit/style.css'

export const html = `
<button type="button" aria-pressed="false">Bold</button>
<div class="writeon-root">
  <div class="writeon-content"></div>
</div>`

// `page` holds the markup above.
export default function demo(page: HTMLElement): () => void {
  const bold = page.querySelector('button') as HTMLButtonElement
  const editor = createEditor({
    // The editor turns this element into the editable area.
    element: page.querySelector('.writeon-content') as HTMLElement,
    extensions: basic(),
    // Required: screen readers announce the editor by this name.
    label: 'Article text',
    placeholder: 'Start writing…',
  })

  // Commands are factories: call toggleBold(), then run the result.
  const onClick = (): void => {
    editor.run(toggleBold())
    // Back to the text, so typing goes on where it was.
    editor.focus()
  }
  bold.addEventListener('click', onClick)

  // Called after every change of the text or the cursor.
  const off = editor.subscribe(() => {
    const isBold = editor.getSnapshot().marks.has('bold')
    bold.setAttribute('aria-pressed', String(isBold))
  })

  return () => {
    off()
    bold.removeEventListener('click', onClick)
    editor.destroy()
  }
}
