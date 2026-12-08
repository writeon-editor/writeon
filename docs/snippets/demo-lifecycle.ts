import { createEditor } from '@writeon/core'
import { toggleBold, toggleItalic } from '@writeon/core/commands'
import { basic } from '@writeon/core/presets'
import '@writeon/kit/style.css'

export const html = `
<div class="buttons">
  <button type="button" data-step="mount">Mount</button>
  <button type="button" data-step="unmount">Unmount</button>
  <button type="button" data-step="both">Bold + italic</button>
  <button type="button" data-step="destroy">Destroy</button>
</div>
<div class="writeon-root">
  <div class="writeon-content"></div>
</div>
<pre class="log"></pre>`

type Step = 'mount' | 'unmount' | 'both' | 'destroy'

// `page` holds the markup above.
export default function demo(page: HTMLElement): () => void {
  const element = page.querySelector('.writeon-content') as HTMLElement
  const log = page.querySelector('.log') as HTMLElement
  const buttons = [
    ...page.querySelectorAll<HTMLButtonElement>('[data-step]'),
  ]
  const lines: string[] = []
  const write = (line: string): void => {
    lines.push(line)
    log.textContent = lines.slice(-10).join('\n')
  }

  // 1. Create: no element is needed yet.
  const editor = createEditor({
    extensions: basic(),
    label: 'Note',
    content: {
      type: 'doc',
      schemaVersion: 1,
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Mount me, then type or press Bold + italic.',
            },
          ],
        },
      ],
    },
  })
  write('created (not mounted)')

  // 3. Read state: the listener gets no value, so read the snapshot.
  // Changes made together cause one call.
  const off = editor.subscribe(() => {
    const { version, marks } = editor.getSnapshot()
    write(
      `listener: version ${version}, marks: ${[...marks].join(', ') || 'none'}`,
    )
  })

  let mounted = false
  const steps: Record<Step, () => void> = {
    // 2. Mount: when the element exists. Document and undo are kept.
    mount: () => {
      editor.mount(element)
      mounted = true
      write('mounted')
    },
    unmount: () => {
      editor.unmount()
      mounted = false
      write('unmounted')
    },
    // Two commands, one listener call.
    both: () => {
      write('run: bold, then italic')
      editor.run(toggleBold())
      editor.run(toggleItalic())
    },
    // 4. Destroy: when the component goes away.
    destroy: () => {
      off()
      editor.destroy()
      mounted = false
      write('destroyed')
    },
  }

  const render = (): void => {
    for (const button of buttons) {
      const step = button.dataset.step as Step
      button.disabled =
        editor.isDestroyed ||
        (step === 'mount' && mounted) ||
        (step === 'unmount' && !mounted)
    }
  }
  const onClick = (event: MouseEvent): void => {
    const step = (event.currentTarget as HTMLElement).dataset
      .step as Step
    steps[step]()
    render()
  }
  for (const button of buttons)
    button.addEventListener('click', onClick)
  render()

  return () => {
    for (const button of buttons)
      button.removeEventListener('click', onClick)
    if (!editor.isDestroyed) steps.destroy()
  }
}
