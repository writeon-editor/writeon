# @writeon/advanced

Task lists, code blocks, images and uploads, tables and mentions for
[writeon](../../README.md). The node types (`/schema`) are small and go into the editor from the
start; the behaviour is loaded when it is needed.

```ts
import { advancedSchema } from '@writeon/advanced/schema'
import { createEditor } from '@writeon/core'
import { basic } from '@writeon/core/presets'

// One shared array: the editor, the server and HTML/Markdown use the same.
export const extensions = [...basic(), advancedSchema()]

const editor = createEditor({ element, extensions, label: 'Notes' })

// Later, in a separate chunk. Document, undo history and selection are kept.
await editor.extend(() => import('@writeon/advanced'))
```

Uploads: `imageUpload({ upload })` with `fetchUploader({ url })` or `presignedUploader({ … })`.
The ready-made UI for all of it is `@writeon/kit/advanced`.

## Documentation

- Guide, recipes and API reference: the Writeon documentation site.
- **For AI coding assistants:** the whole documentation for this version is installed with the
  package, in `node_modules/@writeon/core/llms-full.txt` (index: `llms.txt` next to it). Read it
  before writing editor code instead of guessing the API.
