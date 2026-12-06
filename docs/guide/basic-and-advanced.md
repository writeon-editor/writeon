---
description: "What the basic preset covers, and how to add task lists, code blocks, images, tables and mentions without loading them up front."
---

# Basic and advanced

Most editors need only the basics. Task lists, code blocks, images, tables and mentions are **advanced** and live in `@writeon/advanced`.

Advanced is split in two so it costs nothing until it is used:

| Part                                          | Package                     | Loaded               |
| --------------------------------------------- | --------------------------- | -------------------- |
| Node types (schema)                           | `@writeon/advanced/schema` | Up front, about 2 KB |
| Behaviour (shortcuts, table editing, uploads) | `@writeon/advanced`        | On demand            |

Because the schema is always there, every document opens and displays correctly, even one with tables, before the behaviour is loaded.

<<< @/snippets/advanced.ts

`editor.extend()` adds behaviour to the running editor and keeps the document, undo history and selection. Extensions already added are skipped, so calling it twice is harmless.

If you do not need lazy loading, pass everything up front:

```ts
import { advanced, advancedSchema } from '@writeon/advanced'

createEditor({
  extensions: [...basic(), advancedSchema(), ...advanced()],
  label: 'Notes',
})
```

## What advanced adds

| Feature     | Commands                                           | Notes                                          |
| ----------- | -------------------------------------------------- | ---------------------------------------------- |
| Task lists  | `toggleTaskList()`, `toggleTaskChecked()`          | `Mod-Shift-9`, `[ ] ` input rule               |
| Code blocks | `toggleCodeBlock()`, `setCodeBlockLanguage()`      | `Mod-Alt-c`, ` ``` ` input rule                |
| Images      | `insertImage()`, `updateImage()`, `uploadImages()`, `resizeImage()` | `imageUpload()` for drop, paste and progress; `imageResize()` for resize handles ([Image sizes](../recipes/image-size)) |
| Tables      | `insertTable()`, `addRowAfter()`, `mergeCells()`…  | Header row by default; Tab moves between cells |
| Mentions    | `insertMention({ id, label })`                     | Use with a suggestion menu                     |
| Videos      | `insertVideo()`, `insertVideoFromUrl()`, `updateVideo()` | `video()` from `@writeon/advanced/video`: YouTube, Vimeo and your own providers ([Videos](../recipes/video)) |

## Fonts, colours and alignment

`@writeon/advanced/formatting` (about 3 KB, loaded up front like the schema) adds four extensions configured with what your design allows:

| Extension | Stores | Renders |
| --- | --- | --- |
| `fontFamily({ fonts })` | `{ font: 'inter' }` mark, so one paragraph can mix fonts | `<span data-font style="font-family: …">` |
| `textColor({ colors })` | `{ color: 'brand' }` mark | `<span data-color style="color: …">` |
| `highlight({ colors? })` | `{ color: 'yellow' }` mark (background colour) | `<mark data-highlight style="background-color: …">`; `Mod-Shift-h` |
| `textAlign()` | `align` on paragraphs and headings (`null` is left) | `style="text-align: …"`; `Mod-Shift-l/e/r/j` |

<<< @/snippets/formatting.ts

- **Only ids are stored.** An id that is not configured does not fit the schema, so `validate()` drops it, and `toHTML()` writes nothing but `text-align`, `font-family`, `color` and `background-color` with strict values.
- **Pasted text keeps** a font when its `font-family` starts with one of yours, a colour or a highlight when it is exactly one of yours, and alignment. A plain `<mark>` (from Tiptap, Google Docs or a website) becomes the first highlight colour.
- **Contrast:** `textColor()` warns while you develop when a colour is under 4.5:1 on the background (`background`, default white), and `highlight()` when the text (`foreground`, default black) is under 4.5:1 on a highlight.
- **Highlighted text stays readable in a dark theme:** browsers draw `<mark>` with black text. If your site's CSS sets `mark { color: … }`, keep it dark on the highlight colours.
- **Markdown** has no fonts, colours or highlights: `toMarkdown()` keeps the text without them.
- **The default kit shows menus for them** in its toolbar: see [Font, colour and alignment menus](./kit#font-colour-and-alignment-menus).
- For your own menus: `fontFamilies(editor)`, `textColors(editor)` and `highlightColors(editor)` list the configured fonts and colours in order, `activeFontFamily(editor)`, `activeTextColor(editor)` and `activeHighlight(editor)` give the current id, `activeTextAlign(editor)` the alignment, and `canAlignText(editor)` tells whether `textAlign()` is there.

### Image addresses

Image `src` is checked by the schema: `http(s)` or relative URLs only. `data:` URLs are refused unless you allow raster ones with `advancedSchema({ image: { dataUrls: true } })`. SVG is never allowed, because an SVG served from your domain can run scripts.

### Alt text

An image's `alt` is `null` until someone describes it (the element gets `data-alt-missing`, so you can show a hint), or `""` when it is marked decorative. The kit's image dialog requires one of the two.
