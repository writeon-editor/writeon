import { basic } from '@writeon/core/presets'
import { toSafeHTML, validate } from '@writeon/server'

export const html = `
<p>A request body, as anyone could send it (edit it):</p>
<textarea class="body" rows="14" spellcheck="false"></textarea>
<label>Mode <select>
  <option value="strip">strip</option>
  <option value="strict">strict</option>
</select></label>
<button type="button">validate()</button>
<p>Result:</p>
<pre class="result"></pre>
<p>toSafeHTML(result.doc):</p>
<pre class="html"></pre>`

// The same extensions as the editor.
const extensions = basic()

// Not made by the editor: a javascript: link, a mark and a node
// that do not exist.
const body = {
  type: 'doc',
  schemaVersion: 1,
  content: [
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Click me',
          marks: [
            { type: 'link', attrs: { href: 'javascript:alert(1)' } },
          ],
        },
        { type: 'text', text: ' and read ' },
        {
          type: 'text',
          text: 'this',
          marks: [{ type: 'bold' }, { type: 'spy' }],
        },
      ],
    },
    { type: 'script', content: [{ type: 'text', text: 'steal()' }] },
  ],
}

// `page` holds the markup above. On your server this runs when a
// request comes in; here it runs in the page, to show what it does.
export default function demo(page: HTMLElement): () => void {
  const find = (selector: string) =>
    page.querySelector(selector) as HTMLElement
  const input = find('.body') as HTMLTextAreaElement
  const mode = find('select') as HTMLSelectElement
  const button = find('button')
  const result = find('.result')
  const output = find('.html')
  input.value = JSON.stringify(body, null, 2)

  const check = (): void => {
    let parsed: unknown
    try {
      parsed = JSON.parse(input.value)
    } catch {
      result.textContent = 'Not JSON: answer 400.'
      output.textContent = ''
      return
    }
    const checked = validate(parsed, {
      extensions,
      mode: mode.value as 'strip' | 'strict',
    })
    // `removed` first, before the long document.
    const shown = checked.ok
      ? { ok: true, removed: checked.removed, doc: checked.doc }
      : checked
    result.textContent = JSON.stringify(shown, null, 2)
    // Rejected: answer 422 and store nothing.
    output.textContent = checked.ok
      ? toSafeHTML(checked.doc, { extensions })
      : '(nothing: the document was rejected)'
  }
  button.addEventListener('click', check)
  mode.addEventListener('change', check)
  check()

  return () => {
    button.removeEventListener('click', check)
    mode.removeEventListener('change', check)
  }
}
