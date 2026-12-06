---
description: "Never trust editor output: validate documents on the server and render them as safe HTML."
---

# Security

**The backend never trusts editor output.** Anything the browser sends can be forged; it may not come from the editor at all. Validate before you store a document, and render stored documents with a function that only emits what the schema allows.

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

## In the browser

- Link and image addresses are checked by the schema, so pasted or typed `javascript:` links never enter the document.
- `fromHTML()` and paste parse HTML inside an inert `<template>`: no scripts run and no images load.
- Image uploads refuse SVG by default.
- Videos store a provider and an id, never an address: the player's address is made by your providers' code, so a document cannot frame another site. See [Videos](../recipes/video) for the CSP and the PHP sanitizer.

## Rendering stored documents

Prefer `toSafeHTML()` on the server. If you render on the client with `toHTML()`, render documents that were validated when they were saved.
