# @writeon/kit

The default UI for [writeon](../../README.md): one CSS file, a toolbar, and the advanced UI
(image dialog and uploads, tables, slash commands, mentions, selection bubble). Built on
`@writeon/ui`; themable with CSS variables, dark mode, works on phones.

```tsx
import { advancedSchema } from '@writeon/advanced/schema'
import { basic } from '@writeon/core/presets'
import '@writeon/kit/style.css'
import { Advanced, Toolbar } from '@writeon/kit/react' // or '@writeon/kit/vue'
import { EditorContent, useEditor } from '@writeon/react'

const extensions = [...basic(), advancedSchema()]

export function Editor() {
  const editor = useEditor({ extensions, label: 'Message' })
  return (
    <div className="writeon-root">
      <Toolbar editor={editor} />
      <EditorContent editor={editor} className="writeon-content" />
      <Advanced editor={editor} />
    </div>
  )
}
```

Plain JavaScript: `mountToolbar()` from `@writeon/kit` and `mountAdvanced()` from
`@writeon/kit/advanced`.

## Documentation

- Guide, recipes and API reference: the Writeon documentation site.
- **For AI coding assistants:** the whole documentation for this version is installed with the
  package, in `node_modules/@writeon/core/llms-full.txt` (index: `llms.txt` next to it). Read it
  before writing editor code instead of guessing the API.
