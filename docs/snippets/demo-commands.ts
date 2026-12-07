import { type Command, createEditor, type Editor } from '@writeon/core'
import {
  redo,
  toggleBold,
  toggleBulletList,
  toggleHeading,
  toggleItalic,
  undo,
} from '@writeon/core/commands'
import { basic } from '@writeon/core/presets'
import '@writeon/kit/style.css'

export const html = `
<div class="buttons">
  <button type="button" data-command="bold" aria-pressed="false">Bold</button>
  <button type="button" data-command="italic" aria-pressed="false">Italic</button>
  <button type="button" data-command="heading" aria-pressed="false">Heading</button>
  <button type="button" data-command="list" aria-pressed="false">List</button>
  <button type="button" data-command="undo">Undo</button>
  <button type="button" data-command="redo">Redo</button>
</div>
<div class="writeon-root">
  <div class="writeon-content"></div>
</div>
<p class="state"></p>`

interface Button {
  command: () => Command
  // Whether it is on at the cursor; no `active` for Undo and Redo.
  active?: (editor: Editor) => boolean
}

// The names in data-command above.
type Name = 'bold' | 'italic' | 'heading' | 'list' | 'undo' | 'redo'

const buttons: Record<Name, Button> = {
  bold: { command: toggleBold, active: (e) => e.isActive('bold') },
  italic: {
    command: toggleItalic,
    active: (e) => e.isActive('italic'),
  },
  heading: {
    command: () => toggleHeading(2),
    active: (e) => e.isActive('heading', { level: 2 }),
  },
  list: {
    command: toggleBulletList,
    active: (e) => e.isActive('bulletList'),
  },
  undo: { command: undo },
  redo: { command: redo },
}

// `page` holds the markup above.
export default function demo(page: HTMLElement): () => void {
  const editor = createEditor({
    element: page.querySelector('.writeon-content') as HTMLElement,
    extensions: basic(),
    label: 'Note',
    placeholder: 'Type, select text, press the buttons…',
  })
  const elements = [
    ...page.querySelectorAll<HTMLButtonElement>('[data-command]'),
  ]
  const state = page.querySelector('.state') as HTMLElement

  const onClick = (event: MouseEvent): void => {
    const name = (event.currentTarget as HTMLElement).dataset.command
    editor.run(buttons[name as Name].command())
    editor.focus()
  }
  for (const element of elements)
    element.addEventListener('click', onClick)

  // The UI follows the editor's state.
  const render = (): void => {
    for (const element of elements) {
      const button = buttons[element.dataset.command as Name]
      // can() asks without changing anything.
      element.disabled = !editor.can(button.command())
      if (button.active)
        element.setAttribute(
          'aria-pressed',
          String(button.active(editor)),
        )
    }
    const { block, marks } = editor.getSnapshot()
    const words = editor.getText().split(/\s+/).filter(Boolean).length
    state.textContent =
      `Block: ${block.type} · Marks: ${[...marks].join(', ') || 'none'}` +
      ` · Words: ${words}`
  }
  const off = editor.subscribe(render)
  render()

  return () => {
    off()
    for (const element of elements)
      element.removeEventListener('click', onClick)
    editor.destroy()
  }
}
