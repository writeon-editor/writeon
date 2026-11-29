---
description: "What the basic preset covers, and how to add task lists, code blocks, images, tables and mentions without loading them up front."
---

# Basic and advanced

Most editors need only the basics. Task lists, code blocks, images, tables and mentions are **advanced** and live in `@mfsv-rte/advanced`.

Advanced is split in two so it costs nothing until it is used:

| Part                                          | Package                     | Loaded               |
| --------------------------------------------- | --------------------------- | -------------------- |
| Node types (schema)                           | `@mfsv-rte/advanced/schema` | Up front, about 2 KB |
| Behaviour (shortcuts, table editing, uploads) | `@mfsv-rte/advanced`        | On demand            |

Because the schema is always there, every document opens and displays correctly, even one with tables, before the behaviour is loaded.

<<< @/snippets/advanced.ts

`editor.enable()` adds behaviour to the running editor and keeps the document, undo history and selection. Extensions already added are skipped, so calling it twice is harmless.

If you do not need lazy loading, pass everything up front:

```ts
import { advanced, advancedSchema } from '@mfsv-rte/advanced'

createEditor({ extensions: [...basic(), advancedSchema(), ...advanced()], label: 'Notes' })
```

## What advanced adds

| Feature     | Commands                                           | Notes                                          |
| ----------- | -------------------------------------------------- | ---------------------------------------------- |
| Task lists  | `toggleTaskList()`, `toggleTaskChecked()`          | `Mod-Shift-9`, `[ ] ` input rule               |
| Code blocks | `toggleCodeBlock()`, `setCodeBlockLanguage()`      | `Mod-Alt-c`, ` ``` ` input rule                |
| Images      | `insertImage()`, `updateImage()`, `uploadImages()` | `imageUpload()` for drop, paste and progress   |
| Tables      | `insertTable()`, `addRowAfter()`, `mergeCells()`…  | Header row by default; Tab moves between cells |
| Mentions    | `insertMention({ id, label })`                     | Use with a suggestion menu                     |

### Image addresses

Image `src` is checked by the schema: `http(s)` or relative URLs only. `data:` URLs are refused unless you allow raster ones with `advancedSchema({ image: { dataUrls: true } })`. SVG is never allowed, because an SVG served from your domain can run scripts.

### Alt text

An image's `alt` is `null` until someone describes it (the element gets `data-alt-missing`, so you can show a hint), or `""` when it is marked decorative. The kit's image dialog requires one of the two.
