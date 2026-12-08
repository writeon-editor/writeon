import '@writeon/element/style.css'
// Registers <writeon-editor>.
import '@writeon/element'

// The HTML in the textarea is escaped, as your template prints it.
export const html = `
<form>
  <writeon-editor label="Article text">
    <textarea name="body" required>&lt;p&gt;Hello &lt;b&gt;world&lt;/b&gt;&lt;/p&gt;</textarea>
  </writeon-editor>
  <button type="submit">Save</button>
  <button type="reset">Reset</button>
</form>
<p>What the form sends:</p>
<pre class="sent">Press Save.</pre>`

// `page` holds the markup above.
export default function demo(page: HTMLElement): () => void {
  const form = page.querySelector('form') as HTMLFormElement
  const sent = page.querySelector('.sent') as HTMLElement

  // A real form posts to your server; here it shows the field instead.
  const onSubmit = (event: SubmitEvent): void => {
    event.preventDefault()
    sent.textContent = `body = ${new FormData(form).get('body')}`
  }
  form.addEventListener('submit', onSubmit)
  return () => form.removeEventListener('submit', onSubmit)
}
