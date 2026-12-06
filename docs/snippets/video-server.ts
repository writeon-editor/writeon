import { toSafeHTML, validate } from '@writeon/server'
import { extensions } from './video-providers'

export function checkPost(body: unknown) {
  // The same providers as the editor: a video of any other provider,
  // or an id that does not fit its provider, is removed.
  const result = validate(body, { extensions })
  if (!result.ok) return { errors: result.errors }

  // Each removed video is in result.removed, e.g.
  // { code: 'invalid-attr', message: 'Video: "x/../y" is not a YouTube id. …' }
  return {
    doc: result.doc,
    html: toSafeHTML(result.doc, { extensions }),
    removed: result.removed,
  }
}
