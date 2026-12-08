import { advancedSchema } from '@writeon/advanced/schema'
import {
  createEditor,
  type DocJSON,
  debounce,
  type Editor,
} from '@writeon/core'
import { basic } from '@writeon/core/presets'
import { fromHTML, toHTML } from '@writeon/html'
import { fromMarkdown, toMarkdown } from '@writeon/markdown'

const extensions = [...basic(), advancedSchema()]

declare function saveDraft(doc: DocJSON): Promise<void>
declare const stored: DocJSON

// Save once typing stops for 500 ms.
const save = debounce((editor: Editor) => {
  return saveDraft(editor.getJSON())
}, 500)

const editor = createEditor({
  extensions,
  content: stored,
  label: 'Draft',
  onChange: save,
})

// And once more before the page goes away.
window.addEventListener('pagehide', () => save.flush())

// Replace the whole document (not added to the undo history).
editor.setContent(stored)

// Other formats, always with the same extensions.
const doc = editor.getJSON()
const html = toHTML(doc, { extensions })
const markdown = toMarkdown(doc, { extensions })

const fromOldHtml = fromHTML('<p>Hello <b>world</b></p>', {
  extensions,
})
const fromReadme = fromMarkdown('# Title\n\n- one\n- two', {
  extensions,
})

export { fromOldHtml, fromReadme, html, markdown }
