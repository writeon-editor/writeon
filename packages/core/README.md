# @mfsv-rte/core

The editor of [mfsv-rte](../../README.md): a framework-agnostic, headless, accessible rich text
editor built on ProseMirror. Plain TypeScript, no DOM needed until you mount it (SSR-safe).

```sh
npm install @mfsv-rte/core   # or pnpm add / bun add
```

The ProseMirror packages are peer dependencies (one copy in your app); npm 7+, pnpm and bun
install them for you. With Yarn, add them yourself:

```sh
yarn add @mfsv-rte/core prosemirror-commands prosemirror-history prosemirror-inputrules \
  prosemirror-keymap prosemirror-model prosemirror-schema-list prosemirror-state \
  prosemirror-transform prosemirror-view
```

```ts
import { createEditor, debounce } from '@mfsv-rte/core'
import { toggleBold } from '@mfsv-rte/core/commands'
import { basic } from '@mfsv-rte/core/presets'

const editor = createEditor({
  element: document.querySelector('#editor'),
  extensions: basic(),
  label: 'Article text', // required: names the field for screen readers
  content: savedDoc, // DocJSON from your database
  onChange: debounce((editor) => save(editor.getJSON()), 500),
})

editor.run(toggleBold()) // commands are factories: call them, then run
```

| Entry                       | What it has                                                                  |
| --------------------------- | ---------------------------------------------------------------------------- |
| `@mfsv-rte/core`            | `createEditor`, `DocJSON` and its types, `migrateDoc`, `debounce`, URL rules |
| `@mfsv-rte/core/presets`    | `basic()`: paragraphs, headings, lists, quotes, marks, links, history        |
| `@mfsv-rte/core/commands`   | Command factories for `editor.run()` / `editor.can()`                        |
| `@mfsv-rte/core/extension`  | `defineExtension`, `createSchema`, `docFromJSON`, `markInputRule`            |
| `@mfsv-rte/core/extensions` | The single extensions behind `basic()`                                       |

Store `editor.getJSON()`, not HTML. On the server, check it with `@mfsv-rte/server` before saving.

## Documentation

- Guide, recipes and API reference: the mfsv-rte documentation site.
- **For AI coding assistants:** the whole documentation for this version is installed with the
  package, in `node_modules/@mfsv-rte/core/llms-full.txt` (index: `llms.txt` next to it). Read it
  before writing editor code instead of guessing the API.
