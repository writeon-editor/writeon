# @writeon/core

The editor of [writeon](../../README.md): a framework-agnostic, headless, accessible rich text
editor built on ProseMirror. Plain TypeScript, no DOM needed until you mount it (SSR-safe).

```sh
npm install @writeon/core   # or pnpm add / bun add
```

The ProseMirror packages are peer dependencies (one copy in your app); npm 7+, pnpm and bun
install them for you. With Yarn, add them yourself:

```sh
yarn add @writeon/core prosemirror-commands prosemirror-history prosemirror-inputrules \
  prosemirror-keymap prosemirror-model prosemirror-schema-list prosemirror-state \
  prosemirror-transform prosemirror-view
```

```ts
import { createEditor, debounce } from '@writeon/core'
import { toggleBold } from '@writeon/core/commands'
import { basic } from '@writeon/core/presets'

const editor = createEditor({
  element: document.querySelector('#editor'),
  extensions: basic(),
  label: 'Article text', // required: names the field for screen readers
  content: savedDoc, // DocJSON from your database
  onChange: debounce((editor) => save(editor.getJSON()), 500),
})

editor.run(toggleBold()) // commands are factories: call them, then run
```

| Entry                      | What it has                                                                  |
| -------------------------- | ---------------------------------------------------------------------------- |
| `@writeon/core`            | `createEditor`, `DocJSON` and its types, `migrateDoc`, `debounce`, URL rules |
| `@writeon/core/presets`    | `basic()`: paragraphs, headings, lists, quotes, marks, links, history        |
| `@writeon/core/commands`   | Command factories for `editor.run()` / `editor.can()`                        |
| `@writeon/core/extension`  | `defineExtension`, `createSchema`, `docFromJSON`, `markInputRule`            |
| `@writeon/core/extensions` | The single extensions behind `basic()`                                       |

Store `editor.getJSON()`, not HTML. On the server, check it with `@writeon/server` before saving.

## Documentation

- Guide, recipes and API reference: the Writeon documentation site.
- **For AI coding assistants:** the whole documentation for this version is installed with the
  package, in `node_modules/@writeon/core/llms-full.txt` (index: `llms.txt` next to it). Read it
  before writing editor code instead of guessing the API.
