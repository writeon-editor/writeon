---
description: "Never trust editor output: validate documents on the server and render them as safe HTML."
---

# Security

**The backend never trusts editor output.** Anything the browser sends can be forged; it may not come from the editor at all. Validate before you store a document, and render stored documents with a function that only emits what the schema allows.

Why: the editor runs in the reader's browser, and they control it. With the browser's developer tools or a tool like `curl`, anyone can send your save endpoint any JSON or HTML. If you store it as it is and show it to other people, a `javascript:` link or a `<script>` in it runs in their browsers. This attack is called cross-site scripting (XSS).

## validate() and toSafeHTML()

`@writeon/server` has both. Give it the same extensions as the editor:

<<< @/snippets/server.ts

`validate()`:

- checks the JSON shape and refuses `__proto__`, `constructor` and `prototype` keys;
- enforces limits: size (1 MB), depth (32) and node count (50 000) by default;
- removes unknown nodes, marks and attributes, invalid attribute values and content the schema does not allow;
- removes links and images whose address is not allowed (`javascript:`, `data:` and so on). The allowed protocols are those of `link()` in the extensions you pass (`basic({ link: { protocols } })`), so the server accepts exactly what the editor does; `urls: { protocols }` overrides them;
- in `'strip'` mode (default) returns the cleaned document and what was removed; in `'strict'` mode refuses the whole document instead.

`toSafeHTML()` renders only what the schema knows, escapes all text and checks every URL again.

### Try it {#try-it}

The body below was not made by the editor: it has a `javascript:` link, a mark `spy` and a node `script` that the schema does not know.

- In **strip** mode, the result is `ok: true`: `removed` lists each problem, and the document keeps only the text and marks it may have.
- In **strict** mode, the same body is rejected with the same list in `errors`. Your server answers `422` and stores nothing.
- Break the JSON (delete a brace) and press **validate()**: a real server answers `400` before it calls `validate()`.

<Demo name="validate">

<<< @/snippets/demo-validate.ts

</Demo>

## In the browser

- Link and image addresses are checked by the schema, so pasted or typed `javascript:` links never enter the document.
- `fromHTML()` and paste parse HTML inside an inert `<template>`: no scripts run and no images load.
- Image uploads refuse SVG by default.
- Videos store a provider and an id, never an address: the player's address is made by your providers' code, so a document cannot frame another site. See [Videos](../recipes/video) for the CSP and the PHP sanitizer.

## Rendering stored documents

Prefer `toSafeHTML()` on the server. If you render on the client with `toHTML()`, render documents that were validated when they were saved.
