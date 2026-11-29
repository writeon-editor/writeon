# @mfsv-rte/markdown

`DocJSON` ⇄ Markdown for [mfsv-rte](../../README.md), and pasting Markdown as formatted text.

```ts
import { fromMarkdown, toMarkdown } from '@mfsv-rte/markdown'

const markdown = toMarkdown(editor.getJSON(), { extensions })
const doc = fromMarkdown('# Title\n\n- one\n- two', { extensions })
```

- Raw HTML in Markdown stays text; nothing is executed.
- `@mfsv-rte/markdown/paste`: `markdownPaste()` turns pasted plain-text Markdown into formatting;
  the parser loads on first focus.
- Own syntax: `rules`, `nodes` and `marks` options.

## Documentation

- Guide, recipes and API reference: the mfsv-rte documentation site.
- **For AI coding assistants:** the whole documentation for this version is installed with the
  package, in `node_modules/@mfsv-rte/core/llms-full.txt` (index: `llms.txt` next to it). Read it
  before writing editor code instead of guessing the API.
