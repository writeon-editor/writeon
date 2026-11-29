---
'@writeon/advanced': minor
'@writeon/server': minor
'@writeon/markdown': minor
---

Custom blocks: `@writeon/advanced/embed`.

- `embed({ kinds })`: a block node `{ kind, props }` for content your front end renders (a product list, pickup branches…). Each kind can have typed settings (`string`, `number`, `boolean`, `enum`; required, default, min/max). Rendered as `<div data-embed data-props>[[Label]]</div>`; Markdown `[[kind {json}]]` both ways.
- Commands `insertEmbed(kind, props)`, `updateEmbed(props)`; helpers `embedKinds()`, `selectedEmbed()`, `embedPropsError()`, `embedDefaults()`.
- `@writeon/server`: attributes may be flat objects of plain values (no nesting, no `__proto__`), and a node type can define `validateAttrs(attrs)` for checks across attributes; `validate()` removes nodes that fail it.
