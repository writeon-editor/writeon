import { advancedSchema } from '@mfsv-rte/advanced/schema'
import { basic } from '@mfsv-rte/core/presets'
import { toSafeHTML, validate } from '@mfsv-rte/server'

// The same extensions as the editor, in one shared array.
// The schema built from it is cached.
const extensions = [...basic(), advancedSchema()]

interface Posts {
  save(id: string, doc: unknown, html: string): Promise<void>
}
declare const db: { posts: Posts }

export async function savePost(
  id: string,
  body: unknown,
): Promise<Response> {
  // Never trust what the browser sends.
  // It may not come from the editor at all.
  const result = validate(body, {
    extensions,
    limits: { maxBytes: 500_000 },
  })

  if (!result.ok) {
    return Response.json({ errors: result.errors }, { status: 422 })
  }

  // Save the checked document, not the body.
  // result.removed lists what was dropped (unknown nodes,
  // javascript: links…).
  const html = toSafeHTML(result.doc, { extensions })
  await db.posts.save(id, result.doc, html)

  return Response.json({ removed: result.removed })
}
