---
"@mfsv-rte/html": minor
"@mfsv-rte/markdown": minor
---

Add opt-in paste extensions. `officePaste()` (from `@mfsv-rte/html`) turns Microsoft Word's `mso-list` paragraphs into real nested lists. `markdownPaste()` (from `@mfsv-rte/markdown/paste`) formats plain-text Markdown on paste; its parser loads in the background on first focus, so it adds about 0.6 KB to the main bundle. Paste-as-plain-text and pastes that carry HTML are left alone.
