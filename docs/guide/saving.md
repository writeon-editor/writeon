---
description: "Store the JSON document, save with debounce, and convert to and from HTML and Markdown."
---

# Saving and loading

The editor does not save anything by itself. Your app takes the document with `editor.getJSON()`, sends it to your server, and stores it (for example in a JSON or text column of your database). To edit it again, pass the stored JSON as `content`.

Type in the editor below: every keystroke is a change, but the draft is saved only after you stop typing for half a second. Switch the output to see the same document as HTML and Markdown.

<Demo name="saving">

<<< @/snippets/demo-saving.ts

</Demo>

All of it in one place:

<<< @/snippets/saving.ts

## onChange

`onChange` runs after **every** change. Serializing the document on each keystroke is cheap for small documents, but sending it to the server each time is not: use `debounce()` from `@writeon/core`. It waits until the calls stop for the given time and then runs once, with the last arguments. It has `flush()` to run the pending call now (before navigating away) and `cancel()` to drop it.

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
