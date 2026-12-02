---
description: "Custom blocks your front end renders: a placeholder in the editor, a component on the page, checked on the server."
---

# Custom blocks

Some content is not text: a list of pickup branches, a product carousel, a map. Store it as a **custom block** (an embed) and let your front end render the component.

::: warning Experimental
The `@writeon/advanced/embed` API can still change in a minor release (see [Stability](../guide/stability)). Stored blocks keep loading either way.
:::

<<< @/snippets/embeds.ts

- **The document stores** `{ type: 'embed', attrs: { kind: 'product-list', props: { category: 'drills', limit: 8 } } }`. The user cannot break it by typing: the editor shows it as a `[[Products]]` placeholder that can be selected, moved and deleted.
- **Your front end** finds the block by `kind`, in the JSON or in the HTML from `toHTML()`: `<div data-embed="product-list" data-props="{…}">[[Products]]</div>`. Replace that element with the component; the `[[Products]]` text is the fallback without JavaScript.
- **Settings** (`props`) are typed fields: `string`, `number` (with `min`, `max`, `integer`), `boolean` and `enum` (fixed `options`), each `required` or with a `default`. `embedPropsError(kind, props)` explains what is wrong, for your form.
- **On the server**, `validate()` removes a block whose kind is not configured or whose props do not fit it (unknown fields, wrong types, a missing required field). Props are always a flat object of plain values.
- **Markdown**: `[[product-list {"category":"drills","limit":8}]]` on its own line, read back by `fromMarkdown()`.
- **UI**: `embedKinds(editor)` lists the kinds for your menu; `selectedEmbed(editor)` gives the selected block for a settings form.
