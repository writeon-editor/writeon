---
description: "Move HTML stored by another editor to Writeon: list what would be lost with inspectHTML(), keep what you need, then store JSON."
---

# Moving existing HTML

Content stored by another editor (or written by hand) is HTML with that editor's habits: its classes, its attributes, blocks Writeon has no node for. `fromHTML()` keeps what your extensions describe and drops the rest without a word, so look first.

## 1. See what would be lost

`inspectHTML()` reads like `fromHTML()` and lists what the document does not keep. Run it over every stored value, on the server, with the extensions the editor will use:

<<< @/snippets/inspect-html.ts

Each item has a `kind`:

| `kind` | Means | Example |
| --- | --- | --- |
| `element` | No extension reads this tag. With `textKept: true` it is unwrapped and its text stays; with `false` it is gone with its content. | `span` (kept), `iframe`, `script` |
| `attribute` | An attribute of a read element that is not written back. | `class`, `target`, `data-id` |
| `style` | A `style` declaration that is not written back. | `text-align: justify` without `textAlign()`, `white-space: pre-wrap` |

The list holds everything, also what is usually fine to lose (`class`, a `span` around text). Decide per item; nothing is hidden.

## 2. Keep what you need

- **A formatting extension already does it:** alignment, fonts and colours are in [`@writeon/advanced/formatting`](../guide/basic-and-advanced#fonts-colours-and-alignment). Add it and run the list again.
- **An attribute on a node Writeon has**, for example an id your backend reads from images: an extension with `attributes`, see [Your own extension](./custom-extension#an-attribute-on-an-existing-node).
- **A block Writeon has no node for**, such as a video: a [custom block](./custom-blocks), or your own node in an extension.
- **Classes for looks** (`text-2xl`, `list-disc`): style the rendered content with CSS instead (`.article h2 { … }`). Writeon writes plain, semantic HTML.

Add the same extensions on the server, or `validate()` removes what they keep.

## 3. Store JSON

When the list holds only what you accept to lose, convert each value once and store the JSON document (`schemaVersion` included). From then on the editor loads it as it is, with no parsing and nothing lost on the way; HTML is made from it with `toHTML()` or `toSafeHTML()` when you need it.

If you keep storing HTML, read it with `fromHTML()` where there is a DOM. In Next.js and other server-rendered apps, the server render has none: parse in the browser (load the editor with `next/dynamic` and `ssr: false`), or pass a `document` from linkedom or jsdom.
