---
"@mfsv-rte/html": minor
"@mfsv-rte/server": minor
"@mfsv-rte/react": minor
"@mfsv-rte/vue": minor
---

Add `@mfsv-rte/html` with `toHTML()` (DOM-free, safe by construction) and `fromHTML()` (parses in an inert template and keeps only what the schema allows). `@mfsv-rte/server`'s `toSafeHTML()` now uses the same renderer. `EditorContent` in React and Vue accepts an optional `html` prop so server-rendered pages show the content before the editor mounts.
