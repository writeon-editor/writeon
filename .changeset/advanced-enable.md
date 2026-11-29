---
"@mfsv-rte/core": minor
"@mfsv-rte/advanced": minor
"@mfsv-rte/html": patch
"@mfsv-rte/markdown": minor
---

Add advanced mode. `editor.enable(source)` adds extensions' behaviour to a running editor, keeping the document, undo history and selection. New `@mfsv-rte/advanced` with task lists and code blocks: `advancedSchema()` (node types, always loaded) plus `taskList()` / `codeBlock()` behaviour loaded on demand. HTML and Markdown read and write both node types.
