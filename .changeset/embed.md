---
'@mfsv-rte/advanced': minor
'@mfsv-rte/server': minor
'@mfsv-rte/markdown': minor
---

Custom blocks: `@mfsv-rte/advanced/embed`.

- `embed({ kinds })`: a block node `{ kind, props }` for content your front end renders (a product list, pickup branches…). Each kind can have typed settings (`string`, `number`, `boolean`, `enum`; required, default, min/max). Rendered as `<div data-embed data-props>[[Label]]</div>`; Markdown `[[kind {json}]]` both ways.
- Commands `insertEmbed(kind, props)`, `updateEmbed(props)`; helpers `embedKinds()`, `selectedEmbed()`, `embedPropsError()`, `embedDefaults()`.
- `@mfsv-rte/server`: attributes may be flat objects of plain values (no nesting, no `__proto__`), and a node type can define `validateAttrs(attrs)` for checks across attributes; `validate()` removes nodes that fail it.
