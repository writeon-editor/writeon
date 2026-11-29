# @mfsv-rte/server

Never trust what the browser sends. Validate [mfsv-rte](../../README.md) documents on the server and
render them as safe HTML.

```ts
import { toSafeHTML, validate } from '@mfsv-rte/server'

// The same extensions array as the editor.
const result = validate(body, { extensions, limits: { maxBytes: 500_000 } })
if (!result.ok) return Response.json({ errors: result.errors }, { status: 422 })

const html = toSafeHTML(result.doc, { extensions })
await db.posts.save(id, result.doc, html) // store result.doc, not body
```

- `validate` drops what the schema does not allow (unknown nodes, `javascript:` links…) and lists it
  in `result.removed`; `mode: 'strict'` rejects instead.
- Limits: size, depth and node count.

## Documentation

- Guide, recipes and API reference: the mfsv-rte documentation site.
- **For AI coding assistants:** the whole documentation for this version is installed with the
  package, in `node_modules/@mfsv-rte/core/llms-full.txt` (index: `llms.txt` next to it). Read it
  before writing editor code instead of guessing the API.
