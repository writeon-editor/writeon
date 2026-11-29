# @mfsv-rte/kit

The default UI for [mfsv-rte](../../README.md): one CSS file, a toolbar, and the advanced UI
(image dialog and uploads, tables, slash commands, mentions, selection bubble). Built on
`@mfsv-rte/ui`; themable with CSS variables, dark mode, works on phones.

```tsx
import { advancedSchema } from '@mfsv-rte/advanced/schema'
import { basic } from '@mfsv-rte/core/presets'
import '@mfsv-rte/kit/style.css'
import { Advanced, Toolbar } from '@mfsv-rte/kit/react' // or '@mfsv-rte/kit/vue'
import { EditorContent, useEditor } from '@mfsv-rte/react'

const extensions = [...basic(), advancedSchema()]

export function Editor() {
  const editor = useEditor({ extensions, label: 'Message' })
  return (
    <div className="rte-root">
      <Toolbar editor={editor} />
      <EditorContent editor={editor} className="rte-content" />
      <Advanced editor={editor} />
    </div>
  )
}
```

Plain JavaScript: `mountToolbar()` from `@mfsv-rte/kit` and `mountAdvanced()` from
`@mfsv-rte/kit/advanced`.

## Documentation

- Guide, recipes and API reference: the mfsv-rte documentation site.
- **For AI coding assistants:** the whole documentation for this version is installed with the
  package, in `node_modules/@mfsv-rte/core/llms-full.txt` (index: `llms.txt` next to it). Read it
  before writing editor code instead of guessing the API.
