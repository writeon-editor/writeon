---
description: "Store the JSON document, save with debounce, and convert to and from HTML and Markdown."
---

# Saving and loading

<<< @/snippets/saving.ts

## onChange

`onChange` runs after **every** change. Serializing the document on each keystroke is cheap for small documents, but for saving use `debounce()` from `@writeon/core`: it has `flush()` for the last pending call (before navigating away) and `cancel()`.

## HTML

`@writeon/html` converts both ways:

- `toHTML(doc, { extensions })` renders semantic HTML. It runs on the server too (no DOM needed).
- `fromHTML(html, { extensions })` parses HTML inside an inert `<template>`, so scripts and images in it never run or load. On the server, pass a `document` (for example from `linkedom` or `jsdom`).
- `inspectHTML(html, { extensions })` parses the same way and also lists what the document does not keep. Use it before you move HTML from another editor: see [Moving existing HTML](../recipes/existing-html).

`officePaste()` is an extension that cleans up pastes from Word and Google Docs.

::: tip Rendering user content
`toHTML()` trusts the document it is given. For documents that came from a browser, validate them first, or use `toSafeHTML()` from `@writeon/server`. See [Security](./security).
:::

## Markdown

`@writeon/markdown` reads and writes GitHub-flavoured Markdown, including tables and task lists. Raw HTML in Markdown stays text. Underline has no Markdown syntax and is dropped.

`markdownPaste()` turns pasted Markdown into formatted content; the parser is loaded the first time the editor gets focus.
