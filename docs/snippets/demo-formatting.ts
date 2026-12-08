import {
  activeFontFamily,
  activeHighlight,
  activeTextAlign,
  activeTextColor,
  fontFamilies,
  fontFamily,
  highlight,
  highlightColors,
  setFontFamily,
  setHighlight,
  setTextAlign,
  setTextColor,
  type TextAlignment,
  textAlign,
  textColor,
  textColors,
} from '@writeon/advanced/formatting'
import { createEditor } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import '@writeon/kit/style.css'

export const html = `
<div class="controls">
  <label>Font <select data-name="font"></select></label>
  <label>Colour <select data-name="color"></select></label>
  <label>Highlight <select data-name="highlight"></select></label>
  <label>Align <select data-name="align"></select></label>
</div>
<div class="writeon-root">
  <div class="writeon-content"></div>
</div>
<pre class="json"></pre>`

// `page` holds the markup above.
export default function demo(page: HTMLElement): () => void {
  const find = (selector: string) =>
    page.querySelector(selector) as HTMLElement
  const select = (name: string) =>
    find(`[data-name="${name}"]`) as HTMLSelectElement
  const json = find('.json')
  const editor = createEditor({
    element: find('.writeon-content'),
    // The values your design allows. Documents store only the ids.
    extensions: [
      ...basic(),
      fontFamily({
        fonts: [
          { id: 'sans', label: 'Sans', css: 'system-ui, sans-serif' },
          { id: 'serif', label: 'Serif', css: 'Georgia, serif' },
        ],
      }),
      textColor({
        colors: [
          { id: 'brand', label: 'Red', value: '#C00414' },
          { id: 'muted', label: 'Gray', value: '#475467' },
        ],
      }),
      highlight(),
      textAlign(),
    ],
    label: 'Post',
    content: {
      type: 'doc',
      schemaVersion: 1,
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Select some text, then a colour.' },
          ],
        },
      ],
    },
    // Shows what the document stores.
    onChange: (editor) => {
      json.textContent = JSON.stringify(editor.getJSON(), null, 2)
    },
  })

  // Fill each list from what the editor has; '' is "none".
  const fill = (
    name: string,
    items: { id: string; label: string }[],
  ) => {
    select(name).replaceChildren(
      new Option('—', ''),
      ...items.map((item) => new Option(item.label, item.id)),
    )
  }
  fill('font', [...fontFamilies(editor)])
  fill('color', [...textColors(editor)])
  fill('highlight', [...highlightColors(editor)])
  select('align').replaceChildren(
    ...['left', 'center', 'right', 'justify'].map(
      (value) => new Option(value, value),
    ),
  )

  const onChange = (event: Event): void => {
    const target = event.target as HTMLSelectElement
    // '' becomes null: removes the font, the colour or the highlight.
    const id = target.value || null
    const commands = {
      font: () => setFontFamily(id),
      color: () => setTextColor(id),
      highlight: () => setHighlight(id),
      align: () => setTextAlign(target.value as TextAlignment),
    }
    const name = target.dataset.name as keyof typeof commands
    editor.run(commands[name]())
    editor.focus()
  }
  const controls = find('.controls')
  controls.addEventListener('change', onChange)

  // The lists show what is at the cursor.
  const off = editor.subscribe(() => {
    select('font').value = activeFontFamily(editor) ?? ''
    select('color').value = activeTextColor(editor) ?? ''
    select('highlight').value = activeHighlight(editor) ?? ''
    select('align').value = activeTextAlign(editor) ?? 'left'
  })
  json.textContent = JSON.stringify(editor.getJSON(), null, 2)

  return () => {
    off()
    controls.removeEventListener('change', onChange)
    editor.destroy()
  }
}
