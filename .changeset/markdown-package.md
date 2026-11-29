---
"@mfsv-rte/markdown": minor
---

Add `@mfsv-rte/markdown` with `fromMarkdown()` and `toMarkdown()`, DOM-free, built on marked's lexer. Raw HTML in Markdown stays plain text, unsafe links keep only their text, and output text is escaped so it reads back literally. Custom `rules` (parse) and `nodes`/`marks` (serialize) extend it for your own extensions.
