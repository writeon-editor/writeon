# @writeon/html

`DocJSON` ⇄ HTML for [writeon](../../README.md), and clean pasting from Word and Google Docs.

```ts
import { fromHTML, toHTML } from '@writeon/html'

const html = toHTML(editor.getJSON(), { extensions })
const doc = fromHTML('<p>Hello <b>world</b></p>', { extensions })
```

- `toHTML` renders only what the schema allows. For HTML that other people wrote, render with
  `toSafeHTML` from `@writeon/server` after `validate()`.
- `fromHTML` needs a DOM: in Node pass one, `fromHTML(html, { extensions, document })`
  (e.g. from linkedom).
- `officePaste()` is an extension that cleans pasted Word / Google Docs HTML.

## Documentation

- Guide, recipes and API reference: the Writeon documentation site.
- **For AI coding assistants:** the whole documentation for this version is installed with the
  package, in `node_modules/@writeon/core/llms-full.txt` (index: `llms.txt` next to it). Read it
  before writing editor code instead of guessing the API.
