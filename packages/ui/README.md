# @writeon/ui

Headless UI controllers for [writeon](../../README.md): the behaviour and accessibility of a
toolbar, menus, link form, tooltips, image dialog, selection bubble and suggestion lists, as state
and prop getters. Renders nothing: your markup, your styles.

```ts
import { applyProps, basicToolbarItems, createToolbar } from '@writeon/ui'

const toolbar = createToolbar(editor, { items: basicToolbarItems() })
// toolbar.getRootProps(), toolbar.getItemProps(id): role, roving tabindex,
// aria-pressed, disabled state, shortcuts. Apply them to your elements:
applyProps(toolbarElement, toolbar.getRootProps())
toolbar.subscribe(render)
```

React and Vue get the same controllers as hooks/composables in `@writeon/react` and
`@writeon/vue`. Messages: English by default; `@writeon/ui/locales/uz` and `/ru`.

## Documentation

- Guide, recipes and API reference: the Writeon documentation site.
- **For AI coding assistants:** the whole documentation for this version is installed with the
  package, in `node_modules/@writeon/core/llms-full.txt` (index: `llms.txt` next to it). Read it
  before writing editor code instead of guessing the API.
