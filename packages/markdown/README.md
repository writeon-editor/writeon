# @writeon/markdown

`DocJSON` ⇄ Markdown for [writeon](../../README.md), and pasting Markdown as formatted text.

```ts
import { fromMarkdown, toMarkdown } from '@writeon/markdown'

const markdown = toMarkdown(editor.getJSON(), { extensions })
const doc = fromMarkdown('# Title\n\n- one\n- two', { extensions })
```

- Raw HTML in Markdown stays text; nothing is executed.
- `@writeon/markdown/paste`: `markdownPaste()` turns pasted plain-text Markdown into formatting;
  the parser loads on first focus.
- Own syntax: `rules`, `nodes` and `marks` options.

## Documentation

- Guide, recipes and API reference: the Writeon documentation site.
- **For AI coding assistants:** the whole documentation for this version is installed with the
  package, in `node_modules/@writeon/core/llms-full.txt` (index: `llms.txt` next to it). Read it
  before writing editor code instead of guessing the API.
