import { advancedSchema } from '@writeon/advanced/schema'
import {
  insertVideoFromUrl,
  video,
  videoProviders,
} from '@writeon/advanced/video'
import { createEditor } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import '@writeon/kit/style.css'
import { formatMessage, type Messages } from '@writeon/ui'

export const html = `
<form class="add-video">
  <input name="link" type="url" aria-label="Video link" placeholder="https://youtu.be/…" />
  <button type="submit">Add video</button>
</form>
<p class="message" role="status"></p>
<div class="writeon-root">
  <div class="writeon-content"></div>
</div>`

// Your own button, without the kit: insertVideoFromUrl() does the work.
export default function demo(
  page: HTMLElement,
  messages: Messages,
): () => void {
  const find = (selector: string) =>
    page.querySelector(selector) as HTMLElement
  const editor = createEditor({
    element: find('.writeon-content'),
    extensions: [...basic(), advancedSchema(), video()],
    label: 'Post',
  })
  const form = find('.add-video') as HTMLFormElement
  const message = find('.message')

  const onSubmit = (event: SubmitEvent): void => {
    event.preventDefault()
    const link = new FormData(form).get('link') as string
    // false: none of your providers recognises the link.
    if (editor.run(insertVideoFromUrl(link))) {
      message.textContent = ''
      form.reset()
    } else {
      const providers = videoProviders(editor)
        .filter((provider) => provider.insertable !== false)
        .map((provider) => provider.label)
        .join(', ')
      message.textContent = formatMessage(messages.videoInvalid, {
        providers,
      })
    }
  }
  form.addEventListener('submit', onSubmit)
  return () => {
    form.removeEventListener('submit', onSubmit)
    editor.destroy()
  }
}
