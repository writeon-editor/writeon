---
"@mfsv-rte/server": minor
"@mfsv-rte/core": minor
---

Add `@mfsv-rte/server` with `validate()` (strip/strict modes, size/depth/node limits, URL allow-list, prototype-pollution safe) and `toSafeHTML()` (DOM-free, escaped, schema-only output). Core adds `migrateDoc()` for the document format version, `createSchema()` in `@mfsv-rte/core/extension`, strict attribute validation for heading levels, list numbers and link URLs, and puts `link` first in `basic()` so links are not split by other marks.
