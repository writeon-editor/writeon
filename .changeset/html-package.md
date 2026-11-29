---
"@writeon/html": minor
"@writeon/server": minor
"@writeon/react": minor
"@writeon/vue": minor
---

Add `@writeon/html` with `toHTML()` (DOM-free, safe by construction) and `fromHTML()` (parses in an inert template and keeps only what the schema allows). `@writeon/server`'s `toSafeHTML()` now uses the same renderer. `EditorContent` in React and Vue accepts an optional `html` prop so server-rendered pages show the content before the editor mounts.
