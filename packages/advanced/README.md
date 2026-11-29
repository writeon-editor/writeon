# @mfsv-rte/advanced

Task lists, code blocks, images and uploads, tables and mentions for
[mfsv-rte](../../README.md). The node types (`/schema`) are small and go into the editor from the
start; the behaviour is loaded when it is needed.

```ts
import { advancedSchema } from '@mfsv-rte/advanced/schema'
import { createEditor } from '@mfsv-rte/core'
import { basic } from '@mfsv-rte/core/presets'

// One shared array: the editor, the server and HTML/Markdown use the same.
export const extensions = [...basic(), advancedSchema()]

const editor = createEditor({ element, extensions, label: 'Notes' })

// Later, in a separate chunk. Document, undo history and selection are kept.
await editor.enable(() => import('@mfsv-rte/advanced'))
```

Uploads: `imageUpload({ upload })` with `fetchUploader({ url })` or `presignedUploader({ … })`.
The ready-made UI for all of it is `@mfsv-rte/kit/advanced`.

## Documentation

- Guide, recipes and API reference: the mfsv-rte documentation site.
- **For AI coding assistants:** the whole documentation for this version is installed with the
  package, in `node_modules/@mfsv-rte/core/llms-full.txt` (index: `llms.txt` next to it). Read it
  before writing editor code instead of guessing the API.
