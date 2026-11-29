---
'@mfsv-rte/core': minor
'@mfsv-rte/html': patch
'@mfsv-rte/markdown': patch
'@mfsv-rte/kit': patch
---

Error messages that say how to fix the mistake, and docs inside the package:

- Loading a document with a node or mark no extension defines now names it and points at `advancedSchema()` and `validate()`, instead of ProseMirror's "Unknown node type". Content that does not fit the schema says so the same way. An empty document (`content: []`) is accepted.
- `editor.run()`, `editor.can()` and `tx.run()` throw when given a command factory (`toggleBold` instead of `toggleBold()`); before, nothing happened.
- Duplicate and missing-extension errors say how to configure the preset or what to add.
- New `docFromJSON(schema, json)` in `@mfsv-rte/core/extension`, used by the editor, `toHTML()` and `toMarkdown()`.
- Every package has a README; `@mfsv-rte/core` ships `llms.txt` and `llms-full.txt` (the whole documentation of its version) for AI coding assistants.
