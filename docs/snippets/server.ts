import { advancedSchema } from '@mfsv-rte/advanced/schema'
import { basic } from '@mfsv-rte/core/presets'
import { toSafeHTML, validate } from '@mfsv-rte/server'

// The same extensions as the editor, in one shared array (its schema is cached).
const extensions = [...basic(), advancedSchema()]

declare const db: { posts: { save(id: string, doc: unknown, html: string): Promise<void> } }

export async function savePost(id: string, body: unknown): Promise<Response> {
  // Never trust what the browser sends: it may not come from the editor at all.
  const result = validate(body, { extensions, limits: { maxBytes: 500_000 } })
  if (!result.ok) return Response.json({ errors: result.errors }, { status: 422 })

  // result.removed lists what was dropped (unknown nodes, javascript: links…).
  const html = toSafeHTML(result.doc, { extensions })
  await db.posts.save(id, result.doc, html)
  return Response.json({ removed: result.removed })
}
